use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct MerkleProofStep {
    pub sibling_hash: String,
    pub is_left: bool,
}

pub fn sha256_hex(input: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(input.as_bytes());
    hex::encode(hasher.finalize())
}

pub fn hash_pair(left: &str, right: &str) -> String {
    sha256_hex(&format!("{}:{}", left, right))
}

/// Calcula la raíz criptográfica de un árbol de Merkle binario SHA-256.
pub fn compute_merkle_root(leaves: &[String]) -> String {
    if leaves.is_empty() {
        return "0000000000000000000000000000000000000000000000000000000000000000".to_string();
    }
    let mut layer: Vec<String> = leaves.to_vec();
    while layer.len() > 1 {
        let mut next = Vec::with_capacity((layer.len() + 1) / 2);
        for chunk in layer.chunks(2) {
            if chunk.len() == 2 {
                next.push(hash_pair(&chunk[0], &chunk[1]));
            } else {
                next.push(hash_pair(&chunk[0], &chunk[0]));
            }
        }
        layer = next;
    }
    layer[0].clone()
}

/// Genera la prueba de inclusión (camino de hermanos) para una hoja en el índice dado.
pub fn generate_merkle_proof(leaves: &[String], index: usize) -> Option<Vec<MerkleProofStep>> {
    if index >= leaves.len() || leaves.is_empty() {
        return None;
    }
    let mut proof = Vec::new();
    let mut idx = index;
    let mut layer: Vec<String> = leaves.to_vec();

    while layer.len() > 1 {
        let is_right_child = idx % 2 == 1;
        let sibling_idx = if is_right_child { idx - 1 } else { idx + 1 };
        let sibling_hash = if sibling_idx < layer.len() {
            layer[sibling_idx].clone()
        } else {
            layer[idx].clone()
        };
        proof.push(MerkleProofStep {
            sibling_hash,
            is_left: is_right_child,
        });

        let mut next = Vec::with_capacity((layer.len() + 1) / 2);
        for chunk in layer.chunks(2) {
            if chunk.len() == 2 {
                next.push(hash_pair(&chunk[0], &chunk[1]));
            } else {
                next.push(hash_pair(&chunk[0], &chunk[0]));
            }
        }
        layer = next;
        idx /= 2;
    }

    Some(proof)
}

/// Verifica criptográficamente que `leaf` pertenece al árbol con raíz `expected_root`.
pub fn verify_merkle_proof(leaf: &str, proof: &[MerkleProofStep], expected_root: &str) -> bool {
    let mut current = leaf.to_string();
    for step in proof {
        current = if step.is_left {
            hash_pair(&step.sibling_hash, &current)
        } else {
            hash_pair(&current, &step.sibling_hash)
        };
    }
    current == expected_root
}
