use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};

/// Fases del ciclo de vida de una elección.
/// Máquina de estados estricta: Draft -> Registration -> Voting -> Tallied -> Audited.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum ElectionPhase {
    Draft,
    Registration,
    Voting,
    Tallied,
    Audited,
}

impl ElectionPhase {
    pub fn as_str(&self) -> &'static str {
        match self {
            ElectionPhase::Draft => "Draft",
            ElectionPhase::Registration => "Registration",
            ElectionPhase::Voting => "Voting",
            ElectionPhase::Tallied => "Tallied",
            ElectionPhase::Audited => "Audited",
        }
    }

    pub fn from_str(s: &str) -> Option<Self> {
        match s {
            "Draft" => Some(ElectionPhase::Draft),
            "Registration" => Some(ElectionPhase::Registration),
            "Voting" => Some(ElectionPhase::Voting),
            "Tallied" => Some(ElectionPhase::Tallied),
            "Audited" => Some(ElectionPhase::Audited),
            _ => None,
        }
    }

    pub fn next(&self) -> Option<Self> {
        match self {
            ElectionPhase::Draft => Some(ElectionPhase::Registration),
            ElectionPhase::Registration => Some(ElectionPhase::Voting),
            ElectionPhase::Voting => Some(ElectionPhase::Tallied),
            ElectionPhase::Tallied => Some(ElectionPhase::Audited),
            ElectionPhase::Audited => None,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub enum VoteError {
    InvalidPhaseTransition { from: ElectionPhase, to: ElectionPhase },
    VotingNotOpen(ElectionPhase),
    VoterNotRegistered(String),
    AlreadyVoted(String),
    InvalidCandidate(String),
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Candidate {
    pub id: String,
    pub name: String,
    pub party: String,
    pub votes: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct ElectionState {
    pub id: String,
    pub title: String,
    pub description: String,
    pub phase: ElectionPhase,
    pub registered_voters: HashSet<String>,
    pub voted_voters: HashSet<String>,
    pub candidates: Vec<Candidate>,
    pub blank_votes: u64,
    pub total_ballots: u64,
}

impl ElectionState {
    pub fn new(id: String, title: String, description: String, candidates: Vec<Candidate>) -> Self {
        Self {
            id,
            title,
            description,
            phase: ElectionPhase::Draft,
            registered_voters: HashSet::new(),
            voted_voters: HashSet::new(),
            candidates,
            blank_votes: 0,
            total_ballots: 0,
        }
    }

    /// Invariante formal equivalente al probado en `verified_core.rs` (Verus + Z3):
    /// 1. `voted_voters` es subconjunto estricto o igual de `registered_voters`.
    /// 2. `total_ballots == sum(candidate.votes) + blank_votes`.
    /// 3. `total_ballots == voted_voters.len() as u64` (1 votante = 1 voto).
    pub fn check_invariants(&self) -> bool {
        let sum_candidates: u64 = self.candidates.iter().map(|c| c.votes).sum();
        let subset_ok = self.voted_voters.is_subset(&self.registered_voters);
        let conservation_ok = self.total_ballots == sum_candidates + self.blank_votes;
        let uniqueness_ok = self.total_ballots == self.voted_voters.len() as u64;
        subset_ok && conservation_ok && uniqueness_ok
    }

    pub fn advance_phase(&mut self) -> Result<ElectionPhase, VoteError> {
        let next = self.phase.next().ok_or(VoteError::InvalidPhaseTransition {
            from: self.phase,
            to: self.phase,
        })?;
        self.phase = next;
        Ok(next)
    }

    pub fn register_voter(&mut self, voter_id: String) -> Result<(), VoteError> {
        if self.phase != ElectionPhase::Draft && self.phase != ElectionPhase::Registration {
            return Err(VoteError::InvalidPhaseTransition {
                from: self.phase,
                to: ElectionPhase::Registration,
            });
        }
        self.registered_voters.insert(voter_id);
        Ok(())
    }

    pub fn cast_vote(&mut self, voter_id: &str, candidate_id: Option<&str>) -> Result<(), VoteError> {
        if self.phase != ElectionPhase::Voting {
            return Err(VoteError::VotingNotOpen(self.phase));
        }
        if !self.registered_voters.contains(voter_id) {
            return Err(VoteError::VoterNotRegistered(voter_id.to_string()));
        }
        if self.voted_voters.contains(voter_id) {
            return Err(VoteError::AlreadyVoted(voter_id.to_string()));
        }

        match candidate_id {
            Some(cid) => {
                let cand = self
                    .candidates
                    .iter_mut()
                    .find(|c| c.id == cid)
                    .ok_or_else(|| VoteError::InvalidCandidate(cid.to_string()))?;
                cand.votes += 1;
            }
            None => {
                self.blank_votes += 1;
            }
        }

        self.voted_voters.insert(voter_id.to_string());
        self.total_ballots += 1;
        debug_assert!(self.check_invariants());
        Ok(())
    }

    pub fn results_map(&self) -> HashMap<String, u64> {
        self.candidates
            .iter()
            .map(|c| (c.id.clone(), c.votes))
            .collect()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample_election() -> ElectionState {
        let candidates = vec![
            Candidate { id: "c1".into(), name: "Dra. Elena Vance".into(), party: "Innovación".into(), votes: 0 },
            Candidate { id: "c2".into(), name: "Ing. Mateo Ríos".into(), party: "Transparencia".into(), votes: 0 },
        ];
        ElectionState::new("e1".into(), "Elección 2026".into(), "Demo".into(), candidates)
    }

    #[test]
    fn test_pdd_invariants_and_unique_vote() {
        let mut election = sample_election();
        election.register_voter("v1".into()).unwrap();
        election.register_voter("v2".into()).unwrap();

        assert_eq!(election.advance_phase().unwrap(), ElectionPhase::Registration);
        assert_eq!(election.advance_phase().unwrap(), ElectionPhase::Voting);

        election.cast_vote("v1", Some("c1")).unwrap();
        assert!(election.check_invariants());

        let snapshot = election.clone();
        assert!(matches!(
            election.cast_vote("v1", Some("c2")),
            Err(VoteError::AlreadyVoted(_))
        ));
        assert_eq!(election, snapshot, "Error must leave election state unchanged");

        election.cast_vote("v2", None).unwrap();
        assert_eq!(election.total_ballots, 2);
        assert!(election.check_invariants());
    }

    #[test]
    fn test_strict_lifecycle_and_refusals() {
        let mut election = sample_election();
        election.register_voter("v1".into()).unwrap();

        // Cannot vote in Draft or Registration
        assert!(matches!(election.cast_vote("v1", Some("c1")), Err(VoteError::VotingNotOpen(ElectionPhase::Draft))));
        election.advance_phase().unwrap();
        assert!(matches!(election.cast_vote("v1", Some("c1")), Err(VoteError::VotingNotOpen(ElectionPhase::Registration))));

        // Unregistered voter rejected
        election.advance_phase().unwrap();
        assert!(matches!(election.cast_vote("intruder", Some("c1")), Err(VoteError::VoterNotRegistered(_))));

        // Invalid candidate rejected
        assert!(matches!(election.cast_vote("v1", Some("nonexistent")), Err(VoteError::InvalidCandidate(_))));

        // Close voting -> Tallied -> Audited -> Terminal refusal
        assert_eq!(election.advance_phase().unwrap(), ElectionPhase::Tallied);
        assert!(matches!(election.register_voter("late".into()), Err(VoteError::InvalidPhaseTransition { .. })));
        assert_eq!(election.advance_phase().unwrap(), ElectionPhase::Audited);
        assert!(matches!(election.advance_phase(), Err(VoteError::InvalidPhaseTransition { .. })));
    }
}
