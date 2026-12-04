export const API_BASE = import.meta.env.PROD ? '/api' : 'http://localhost:3001/api';

export type ElectionPhase = 'Draft' | 'Registration' | 'Voting' | 'Tallied' | 'Audited';

export const PHASE_LABELS: Record<ElectionPhase, string> = {
  Draft: 'Borrador',
  Registration: 'Empadronamiento',
  Voting: 'Votación',
  Tallied: 'Escrutada',
  Audited: 'Auditada',
};

export function formatPhase(phase: ElectionPhase | string): string {
  return PHASE_LABELS[phase as ElectionPhase] ?? phase;
}

export interface Candidate {
  id: string;
  name: string;
  party: string;
  votes: number;
}

export interface ElectionSummary {
  id: string;
  title: string;
  description: string;
  phase: ElectionPhase;
  candidates: Candidate[];
  blank_votes: number;
  total_ballots: number;
  registered_count: number;
  voted_count: number;
  invariants_ok: boolean;
  merkle_root: string;
}

export interface MerkleProofStep {
  sibling_hash: string;
  is_left: boolean;
}

export interface AuditEntry {
  index: number;
  election_id: string;
  timestamp: string;
  prev_hash: string;
  receipt_hash: string;
  merkle_root: string;
  phase: ElectionPhase;
}

export interface AuditResponse {
  election_id: string;
  chain_valid: boolean;
  merkle_root: string;
  total_entries: number;
  entries: AuditEntry[];
}

export interface VerifyReceiptResponse {
  found: boolean;
  chain_valid: boolean;
  merkle_valid: boolean;
  merkle_root: string;
  proof: MerkleProofStep[];
  entry: AuditEntry | null;
}

export interface VoterRollEntry {
  voter_id: string;
  full_name: string;
  has_voted: boolean;
}

export interface VerificationReport {
  verus_status: string;
  verus_verified_functions: number;
  verus_errors: number;
  lint_status: string;
  mutation_results: {
    id: string;
    description: string;
    status: string;
    verifier_output: string;
  }[];
  trusted_boundary_components: {
    name: string;
    role: string;
    verification_method: string;
  }[];
}
