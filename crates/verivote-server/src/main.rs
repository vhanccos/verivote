mod auth;
mod db;
mod merkle;
mod routes;

use auth::AuthService;
use db::init_db;
use routes::{build_router, AppState};
use tokio::sync::broadcast;

#[tokio::main]
async fn main() {
    let pool = init_db("sqlite:verivote.db?mode=rwc")
        .await
        .expect("Failed to initialize SQLite database");
    let auth = AuthService::new("verivote-dev-secret-2026");
    let (tx, _) = broadcast::channel(64);

    let app = build_router(AppState { pool, auth, tx });

    let port = std::env::var("PORT").unwrap_or_else(|_| "3001".to_string());
    let addr = format!("0.0.0.0:{}", port);
    let listener = tokio::net::TcpListener::bind(&addr)
        .await
        .expect("Failed to bind port");
    println!("VeriVote Server listening on http://{}", addr);
    axum::serve(listener, app).await.unwrap();
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::auth::Role;
    use crate::merkle::{compute_merkle_root, generate_merkle_proof, sha256_hex, verify_merkle_proof};
    use axum::{
        body::Body,
        http::{Request, StatusCode},
    };
    use http_body_util::BodyExt;
    use serde_json::Value;
    use tower::ServiceExt;

    #[test]
    fn test_merkle_tree_inclusion_and_tamper_detection() {
        let leaves = vec![
            sha256_hex("ballot-0"),
            sha256_hex("ballot-1"),
            sha256_hex("ballot-2"),
            sha256_hex("ballot-3"),
            sha256_hex("ballot-4"),
        ];
        let root = compute_merkle_root(&leaves);
        for (idx, leaf) in leaves.iter().enumerate() {
            let proof = generate_merkle_proof(&leaves, idx).expect("proof exists");
            assert!(verify_merkle_proof(leaf, &proof, &root));
            assert!(!verify_merkle_proof(&sha256_hex("forged"), &proof, &root));
        }
    }

    #[test]
    fn test_jwt_auth_trusted_boundary() {
        let auth = AuthService::new("test-secret");
        let token = auth.issue_token("v1", Role::Voter, Some("e1".into())).unwrap();
        let claims = auth.verify_token(&token).unwrap();
        assert_eq!(claims.sub, "v1");
        assert_eq!(claims.role, Role::Voter);
        assert!(auth.verify_token("invalid.jwt.token").is_err());
    }

    #[tokio::test]
    async fn test_end_to_end_sqlite_vote_and_double_vote_rejection() {
        let pool = init_db("sqlite::memory:").await.unwrap();
        let auth = AuthService::new("e2e-secret");
        let (tx, _) = broadcast::channel(16);
        let app = build_router(AppState { pool, auth, tx });

        // 1. Issue voter token for 20260013 (pending voter) in seeded election
        let auth_req = Request::builder()
            .method("POST")
            .uri("/api/auth/token")
            .header("content-type", "application/json")
            .body(Body::from(r#"{"voter_id":"20260013","election_id":"elec-consejo-2026"}"#))
            .unwrap();
        let auth_res = app.clone().oneshot(auth_req).await.unwrap();
        assert_eq!(auth_res.status(), StatusCode::OK);
        let auth_body: Value = serde_json::from_slice(&auth_res.into_body().collect().await.unwrap().to_bytes()).unwrap();
        let token = auth_body["token"].as_str().unwrap().to_string();

        // 2. Cast first vote -> 200 OK + receipt + merkle proof
        let vote_req = Request::builder()
            .method("POST")
            .uri("/api/elections/elec-consejo-2026/vote")
            .header("content-type", "application/json")
            .header("authorization", format!("Bearer {}", token))
            .body(Body::from(r#"{"candidate_id":"c1"}"#))
            .unwrap();
        let vote_res = app.clone().oneshot(vote_req).await.unwrap();
        assert_eq!(vote_res.status(), StatusCode::OK);
        let vote_body: Value = serde_json::from_slice(&vote_res.into_body().collect().await.unwrap().to_bytes()).unwrap();
        let receipt = vote_body["receipt_hash"].as_str().unwrap().to_string();
        assert_eq!(vote_body["invariants_ok"], true);

        // 3. Second vote with same voter token -> 409 Conflict
        let dup_req = Request::builder()
            .method("POST")
            .uri("/api/elections/elec-consejo-2026/vote")
            .header("content-type", "application/json")
            .header("authorization", format!("Bearer {}", token))
            .body(Body::from(r#"{"candidate_id":"c2"}"#))
            .unwrap();
        let dup_res = app.clone().oneshot(dup_req).await.unwrap();
        assert_eq!(dup_res.status(), StatusCode::CONFLICT);

        // 4. Verify cryptographic receipt + Merkle proof via audit endpoint
        let verify_req = Request::builder()
            .method("GET")
            .uri(format!("/api/elections/elec-consejo-2026/audit/verify/{}", receipt))
            .body(Body::empty())
            .unwrap();
        let verify_res = app.clone().oneshot(verify_req).await.unwrap();
        assert_eq!(verify_res.status(), StatusCode::OK);
        let verify_body: Value = serde_json::from_slice(&verify_res.into_body().collect().await.unwrap().to_bytes()).unwrap();
        assert_eq!(verify_body["found"], true);
        assert_eq!(verify_body["chain_valid"], true);
        assert_eq!(verify_body["merkle_valid"], true);
    }
}
