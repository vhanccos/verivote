use crate::merkle::{compute_merkle_root, sha256_hex};
use sqlx::{sqlite::SqlitePoolOptions, Row, SqlitePool};
use std::collections::HashSet;
use verivote_core::{Candidate, ElectionPhase, ElectionState};

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct AuditEntry {
    pub index: u64,
    pub election_id: String,
    pub timestamp: String,
    pub prev_hash: String,
    pub receipt_hash: String,
    pub merkle_root: String,
    pub phase: ElectionPhase,
}

#[derive(Debug, Clone, serde::Serialize, serde::Deserialize)]
pub struct VoterRollEntry {
    pub voter_id: String,
    pub full_name: String,
    pub has_voted: bool,
}

pub async fn init_db(database_url: &str) -> Result<SqlitePool, sqlx::Error> {
    let pool = SqlitePoolOptions::new()
        .max_connections(5)
        .connect(database_url)
        .await?;

    sqlx::query(
        r#"
        CREATE TABLE IF NOT EXISTS elections (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            phase TEXT NOT NULL,
            blank_votes INTEGER NOT NULL DEFAULT 0,
            total_ballots INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS candidates (
            id TEXT NOT NULL,
            election_id TEXT NOT NULL,
            name TEXT NOT NULL,
            party TEXT NOT NULL,
            votes INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY (id, election_id),
            FOREIGN KEY (election_id) REFERENCES elections(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS voters (
            voter_id TEXT NOT NULL,
            election_id TEXT NOT NULL,
            full_name TEXT NOT NULL,
            has_voted INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY (voter_id, election_id),
            FOREIGN KEY (election_id) REFERENCES elections(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS audit_ledger (
            block_index INTEGER NOT NULL,
            election_id TEXT NOT NULL,
            timestamp TEXT NOT NULL,
            prev_hash TEXT NOT NULL,
            receipt_hash TEXT NOT NULL,
            merkle_root TEXT NOT NULL,
            phase TEXT NOT NULL,
            PRIMARY KEY (block_index, election_id),
            FOREIGN KEY (election_id) REFERENCES elections(id) ON DELETE CASCADE
        );
        "#,
    )
    .execute(&pool)
    .await?;

    seed_if_empty(&pool).await?;
    Ok(pool)
}

async fn seed_audit_blocks(
    pool: &SqlitePool,
    election_id: &str,
    count: usize,
    phase: &str,
    base_ts: &str,
) -> Result<(), sqlx::Error> {
    let mut prev_hash =
        "0000000000000000000000000000000000000000000000000000000000000000".to_string();
    let mut leaves = Vec::with_capacity(count);
    for idx in 0..count {
        let receipt_hash = sha256_hex(&format!("seed:{}:{}:{}", election_id, idx, prev_hash));
        leaves.push(receipt_hash.clone());
        let merkle_root = compute_merkle_root(&leaves);
        sqlx::query(
            "INSERT INTO audit_ledger (block_index, election_id, timestamp, prev_hash, receipt_hash, merkle_root, phase) VALUES (?, ?, ?, ?, ?, ?, ?)",
        )
        .bind(idx as i64)
        .bind(election_id)
        .bind(base_ts)
        .bind(&prev_hash)
        .bind(&receipt_hash)
        .bind(&merkle_root)
        .bind(phase)
        .execute(pool)
        .await?;
        prev_hash = receipt_hash;
    }
    Ok(())
}

async fn seed_if_empty(pool: &SqlitePool) -> Result<(), sqlx::Error> {
    let count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM elections")
        .fetch_one(pool)
        .await?;
    if count > 0 {
        return Ok(());
    }

    let names = [
        "Valeria Torres Quispe", "Sebastián Paredes Vega", "Camila Navarro Díaz",
        "Diego Salazar Mendoza", "Lucía Herrera Castro", "Mateo Aguilar Flores",
        "Andrea Morales Ruiz", "Gabriel Rojas Luna", "Sofía Ramírez Chávez",
        "Alejandro Vargas León", "Mariana Castillo Soto", "Daniela Guzmán Ortiz",
        "Javier Mendoza Cruz", "Paula Delgado Ríos", "Fernando Reyes Silva",
        "Natalia Campos Peña", "Ricardo Núñez Gil", "Claudia Medina Ramos",
        "Esteban Romero Vera", "Adriana Benítez Mora", "Cristian Suárez Cano",
        "Verónica Molina Lara", "Gonzalo Herrera Paz", "Isabel Ortega Fuentes",
        "Tomás Delgado Vidal", "Renata Ibáñez Solís", "Hugo Cabrera Márquez",
        "Jimena Lozano Tapia", "Óscar Serrano Ávila", "Lorena Márquez Bravo",
        "Emilio Cordero Arias", "Mónica Pacheco Méndez", "Raúl Espinoza Franco",
        "Beatriz Navarro Ponce", "Nicolás Miranda Rey", "Carolina Gallegos Soto",
        "Iván Calderón Duarte", "Julieta Acosta Campos", "Marcos Ibarra León",
        "Elena Villalobos Cruz",
    ];

    // 1. Elección Histórica Auditada (2025) - 40 electores, 34 votos y 34 bloques Merkle
    sqlx::query(
        "INSERT INTO elections (id, title, description, phase, blank_votes, total_ballots, created_at) VALUES (?, ?, ?, 'Audited', 2, 34, '2025-11-15T09:00:00Z')",
    )
    .bind("elec-decano-2025")
    .bind("Elección Decanato de Ingeniería 2025")
    .bind("Proceso electoral concluido y auditado públicamente. Resultados oficiales certificados.")
    .execute(pool)
    .await?;

    for (id, name, party, votes) in [
        ("c1", "Dr. Carlos Mendoza", "Excelencia Académica", 16),
        ("c2", "Dra. Patricia Rojas", "Innovación & Industria", 11),
        ("c3", "Mg. Andrés Silva", "Gestión Transparente", 5),
    ] {
        sqlx::query("INSERT INTO candidates (id, election_id, name, party, votes) VALUES (?, 'elec-decano-2025', ?, ?, ?)")
            .bind(id)
            .bind(name)
            .bind(party)
            .bind(votes)
            .execute(pool)
            .await?;
    }
    for (i, fname) in names.iter().enumerate() {
        let vid = format!("2025{:04}", i + 1);
        let hv = if i < 34 { 1 } else { 0 };
        sqlx::query("INSERT INTO voters (voter_id, election_id, full_name, has_voted) VALUES (?, 'elec-decano-2025', ?, ?)")
            .bind(&vid)
            .bind(*fname)
            .bind(hv)
            .execute(pool)
            .await?;
    }
    seed_audit_blocks(pool, "elec-decano-2025", 34, "Voting", "2025-11-15T14:22:10Z").await?;

    // 2. Elección Activa en Votación (2026) - 25 electores (12 votaron, 13 pendientes: 20260013..20260025)
    sqlx::query(
        "INSERT INTO elections (id, title, description, phase, blank_votes, total_ballots, created_at) VALUES (?, ?, ?, 'Voting', 1, 12, '2026-12-03T08:00:00Z')",
    )
    .bind("elec-consejo-2026")
    .bind("Elección Consejo Universitario 2026")
    .bind("Jornada electoral oficial para la elección de representantes ante el Consejo Universitario.")
    .execute(pool)
    .await?;

    for (id, name, party, votes) in [
        ("c1", "Dra. Elena Vance", "Coalición Ciencia & Ética", 5),
        ("c2", "Ing. Mateo Ríos", "Movimiento Transparencia Digital", 4),
        ("c3", "Lic. Sofía Mendoza", "Frente Universitario Sostenible", 2),
    ] {
        sqlx::query("INSERT INTO candidates (id, election_id, name, party, votes) VALUES (?, 'elec-consejo-2026', ?, ?, ?)")
            .bind(id)
            .bind(name)
            .bind(party)
            .bind(votes)
            .execute(pool)
            .await?;
    }

    for (i, fname) in names.iter().take(25).enumerate() {
        let vid = format!("2026{:04}", i + 1);
        let hv = if i < 12 { 1 } else { 0 };
        sqlx::query("INSERT INTO voters (voter_id, election_id, full_name, has_voted) VALUES (?, 'elec-consejo-2026', ?, ?)")
            .bind(&vid)
            .bind(*fname)
            .bind(hv)
            .execute(pool)
            .await?;
    }
    seed_audit_blocks(pool, "elec-consejo-2026", 12, "Voting", "2026-12-03T10:15:00Z").await?;

    // 3. Consulta en Empadronamiento (2026) - 15 electores registrados
    sqlx::query(
        "INSERT INTO elections (id, title, description, phase, blank_votes, total_ballots, created_at) VALUES (?, ?, ?, 'Registration', 0, 0, '2026-12-03T12:00:00Z')",
    )
    .bind("consulta-presupuesto-2026")
    .bind("Consulta de Presupuesto Participativo 2026")
    .bind("Priorización de proyectos de infraestructura tecnológica y laboratorios del campus.")
    .execute(pool)
    .await?;

    for (id, name, party) in [
        ("p1", "Laboratorio de Cómputo de Alto Rendimiento", "Facultad de Ingeniería"),
        ("p2", "Red Campus Wi-Fi 7 & Fibra Óptica", "Dirección de Infraestructura TI"),
        ("p3", "Centro de Investigación en Ciberseguridad", "Escuela de Posgrado"),
    ] {
        sqlx::query("INSERT INTO candidates (id, election_id, name, party, votes) VALUES (?, 'consulta-presupuesto-2026', ?, ?, 0)")
            .bind(id)
            .bind(name)
            .bind(party)
            .execute(pool)
            .await?;
    }
    for (i, fname) in names.iter().take(15).enumerate() {
        let vid = format!("2026{:04}", i + 1);
        sqlx::query("INSERT INTO voters (voter_id, election_id, full_name, has_voted) VALUES (?, 'consulta-presupuesto-2026', ?, 0)")
            .bind(&vid)
            .bind(*fname)
            .execute(pool)
            .await?;
    }

    // 4. Elección en Draft (2026) - 10 electores pre-cargados
    sqlx::query(
        "INSERT INTO elections (id, title, description, phase, blank_votes, total_ballots, created_at) VALUES (?, ?, ?, 'Draft', 0, 0, '2026-12-03T13:00:00Z')",
    )
    .bind("eleccion-comite-etica-2026")
    .bind("Elección Comité de Ética y Transparencia 2026")
    .bind("Renovación parcial de miembros del Comité de Ética Institucional.")
    .execute(pool)
    .await?;

    for (id, name, party) in [
        ("e1", "Dr. Héctor Morales", "Lista Integridad"),
        ("e2", "Dra. Carmen Delgado", "Lista Probidad"),
    ] {
        sqlx::query("INSERT INTO candidates (id, election_id, name, party, votes) VALUES (?, 'eleccion-comite-etica-2026', ?, ?, 0)")
            .bind(id)
            .bind(name)
            .bind(party)
            .execute(pool)
            .await?;
    }
    for (i, fname) in names.iter().take(10).enumerate() {
        let vid = format!("2026{:04}", i + 1);
        sqlx::query("INSERT INTO voters (voter_id, election_id, full_name, has_voted) VALUES (?, 'eleccion-comite-etica-2026', ?, 0)")
            .bind(&vid)
            .bind(*fname)
            .execute(pool)
            .await?;
    }

    Ok(())
}

pub async fn load_election_state(pool: &SqlitePool, election_id: &str) -> Result<Option<ElectionState>, sqlx::Error> {
    let row = sqlx::query("SELECT id, title, description, phase, blank_votes, total_ballots FROM elections WHERE id = ?")
        .bind(election_id)
        .fetch_optional(pool)
        .await?;

    let Some(r) = row else { return Ok(None); };
    let phase_str: String = r.get("phase");
    let phase = ElectionPhase::from_str(&phase_str).unwrap_or(ElectionPhase::Draft);

    let cand_rows = sqlx::query("SELECT id, name, party, votes FROM candidates WHERE election_id = ? ORDER BY id ASC")
        .bind(election_id)
        .fetch_all(pool)
        .await?;
    let candidates = cand_rows
        .into_iter()
        .map(|cr| Candidate {
            id: cr.get("id"),
            name: cr.get("name"),
            party: cr.get("party"),
            votes: cr.get::<i64, _>("votes") as u64,
        })
        .collect();

    let voter_rows = sqlx::query("SELECT voter_id, has_voted FROM voters WHERE election_id = ?")
        .bind(election_id)
        .fetch_all(pool)
        .await?;
    let mut registered_voters = HashSet::new();
    let mut voted_voters = HashSet::new();
    for vr in voter_rows {
        let vid: String = vr.get("voter_id");
        let hv: i64 = vr.get("has_voted");
        registered_voters.insert(vid.clone());
        if hv != 0 {
            voted_voters.insert(vid);
        }
    }

    Ok(Some(ElectionState {
        id: r.get("id"),
        title: r.get("title"),
        description: r.get("description"),
        phase,
        registered_voters,
        voted_voters,
        candidates,
        blank_votes: r.get::<i64, _>("blank_votes") as u64,
        total_ballots: r.get::<i64, _>("total_ballots") as u64,
    }))
}

pub async fn list_elections(pool: &SqlitePool) -> Result<Vec<ElectionState>, sqlx::Error> {
    let ids: Vec<String> = sqlx::query_scalar("SELECT id FROM elections ORDER BY created_at DESC")
        .fetch_all(pool)
        .await?;
    let mut out = Vec::with_capacity(ids.len());
    for id in ids {
        if let Some(el) = load_election_state(pool, &id).await? {
            out.push(el);
        }
    }
    Ok(out)
}

pub async fn load_audit_entries(pool: &SqlitePool, election_id: &str) -> Result<Vec<AuditEntry>, sqlx::Error> {
    let rows = sqlx::query(
        "SELECT block_index, election_id, timestamp, prev_hash, receipt_hash, merkle_root, phase FROM audit_ledger WHERE election_id = ? ORDER BY block_index ASC",
    )
    .bind(election_id)
    .fetch_all(pool)
    .await?;

    Ok(rows
        .into_iter()
        .map(|r| {
            let p_str: String = r.get("phase");
            AuditEntry {
                index: r.get::<i64, _>("block_index") as u64,
                election_id: r.get("election_id"),
                timestamp: r.get("timestamp"),
                prev_hash: r.get("prev_hash"),
                receipt_hash: r.get("receipt_hash"),
                merkle_root: r.get("merkle_root"),
                phase: ElectionPhase::from_str(&p_str).unwrap_or(ElectionPhase::Voting),
            }
        })
        .collect())
}

pub async fn load_voter_roll(pool: &SqlitePool, election_id: &str) -> Result<Vec<VoterRollEntry>, sqlx::Error> {
    let rows = sqlx::query("SELECT voter_id, full_name, has_voted FROM voters WHERE election_id = ? ORDER BY voter_id ASC")
        .bind(election_id)
        .fetch_all(pool)
        .await?;
    Ok(rows
        .into_iter()
        .map(|r| VoterRollEntry {
            voter_id: r.get("voter_id"),
            full_name: r.get("full_name"),
            has_voted: r.get::<i64, _>("has_voted") != 0,
        })
        .collect())
}
