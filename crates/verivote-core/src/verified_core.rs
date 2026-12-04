use vstd::prelude::*;

verus! {

/// Fases estrictas del ciclo de vida electoral.
#[derive(PartialEq, Eq, Copy, Clone)]
pub enum Phase {
    Draft,
    Registration,
    Voting,
    Tallied,
    Audited,
}

#[derive(PartialEq, Eq, Copy, Clone)]
pub enum BallotError {
    WrongPhase,
    NotRegistered,
    AlreadyVoted,
    InvalidCandidate,
    Overflow,
}

#[derive(PartialEq, Eq, Copy, Clone)]
pub enum Choice {
    Blank,
    Candidate(u8), // 0, 1, or 2
}

/// Estado formalmente verificado de una elección de hasta 3 candidatos.
/// Modela el núcleo crítico de VeriVote demostrado por Verus + Z3 para TODAS las entradas posibles.
#[derive(PartialEq, Eq, Copy, Clone)]
pub struct VerifiedElection {
    pub phase: Phase,
    pub num_candidates: u8,
    pub c0_votes: u64,
    pub c1_votes: u64,
    pub c2_votes: u64,
    pub blank_votes: u64,
    pub total_ballots: u64,
    pub registered_count: u64,
    pub voted_count: u64,
}

impl VerifiedElection {
    /// Invariante matemático del núcleo electoral (ghost spec):
    /// 1. Conservación exacta de boletas: total_ballots == c0 + c1 + c2 + blank.
    /// 2. Unicidad 1-a-1: total_ballots == voted_count <= registered_count.
    /// 3. El número de candidatos válidos está acotado (1..=3).
    pub open spec fn inv(&self) -> bool {
        &&& (1 <= self.num_candidates && self.num_candidates <= 3)
        &&& (self.c0_votes as int + self.c1_votes as int + self.c2_votes as int + self.blank_votes as int == self.total_ballots as int)
        &&& (self.total_ballots == self.voted_count)
        &&& (self.voted_count <= self.registered_count)
        &&& (self.num_candidates < 2 ==> self.c1_votes == 0)
        &&& (self.num_candidates < 3 ==> self.c2_votes == 0)
    }

    /// Transición estricta de fases: Draft -> Registration -> Voting -> Tallied -> Audited.
    pub open spec fn spec_next_phase(p: Phase) -> Option<Phase> {
        match p {
            Phase::Draft => Some(Phase::Registration),
            Phase::Registration => Some(Phase::Voting),
            Phase::Voting => Some(Phase::Tallied),
            Phase::Tallied => Some(Phase::Audited),
            Phase::Audited => None,
        }
    }

    pub open spec fn spec_choice_valid(choice: Choice, num_candidates: u8) -> bool {
        match choice {
            Choice::Blank => true,
            Choice::Candidate(idx) => idx < num_candidates,
        }
    }
}

/// Inicializa una elección en fase Draft garantizando todos los invariantes.
pub fn new_election(num_candidates: u8) -> (res: VerifiedElection)
    requires
        1 <= num_candidates && num_candidates <= 3,
    ensures
        res.inv(),
        res.phase == Phase::Draft,
        res.total_ballots == 0,
        res.registered_count == 0,
{
    VerifiedElection {
        phase: Phase::Draft,
        num_candidates,
        c0_votes: 0,
        c1_votes: 0,
        c2_votes: 0,
        blank_votes: 0,
        total_ballots: 0,
        registered_count: 0,
        voted_count: 0,
    }
}

/// Registra un votante en el padrón electoral (solo permitido en Draft o Registration).
pub fn register_voter(el: &mut VerifiedElection) -> (res: Result<(), BallotError>)
    requires
        old(el).inv(),
        old(el).registered_count < u64::MAX,
    ensures
        final(el).inv(),
        (old(el).phase == Phase::Draft || old(el).phase == Phase::Registration) <==> res is Ok,
        res is Ok ==> (final(el).registered_count == old(el).registered_count + 1 && final(el).total_ballots == old(el).total_ballots),
        res is Err ==> (*final(el) == *old(el)),
{
    match el.phase {
        Phase::Draft | Phase::Registration => {
            el.registered_count = el.registered_count + 1;
            Ok(())
        }
        _ => Err(BallotError::WrongPhase),
    }
}

/// Avanza la máquina de estados electoral exactamente un paso hacia adelante.
pub fn advance_phase(el: &mut VerifiedElection) -> (res: Result<Phase, BallotError>)
    requires
        old(el).inv(),
    ensures
        final(el).inv(),
        VerifiedElection::spec_next_phase(old(el).phase) is Some <==> res is Ok,
        res matches Ok(next) ==> (Some(next) == VerifiedElection::spec_next_phase(old(el).phase) && final(el).phase == next),
        res is Err ==> (*final(el) == *old(el)),
{
    let next = match el.phase {
        Phase::Draft => Phase::Registration,
        Phase::Registration => Phase::Voting,
        Phase::Voting => Phase::Tallied,
        Phase::Tallied => Phase::Audited,
        Phase::Audited => return Err(BallotError::WrongPhase),
    };
    el.phase = next;
    Ok(next)
}

/// Especificación formal completa de emisión de voto ("if and only if" en todas las condiciones):
/// - Solo en fase Voting.
/// - Solo votante empadronado (`is_registered`) que NO haya votado (`!has_voted`).
/// - Solo opción válida (`Blank` o `Candidate(idx)` con `idx < num_candidates`).
/// - Conserva `inv()`, incrementa `total_ballots` y `voted_count` exactamente en 1,
///   y ante cualquier error deja el estado intacto.
pub fn cast_vote_verified(
    el: &mut VerifiedElection,
    is_registered: bool,
    has_voted: bool,
    choice: Choice,
) -> (res: Result<(), BallotError>)
    requires
        old(el).inv(),
    ensures
        final(el).inv(),
        (
            old(el).phase == Phase::Voting
            && is_registered
            && !has_voted
            && (old(el).voted_count < old(el).registered_count)
            && VerifiedElection::spec_choice_valid(choice, old(el).num_candidates)
        ) <==> (res is Ok),
        res is Ok ==> (
            final(el).total_ballots == old(el).total_ballots + 1
            && final(el).voted_count == old(el).voted_count + 1
            && final(el).phase == old(el).phase
            && final(el).registered_count == old(el).registered_count
        ),
        res is Err ==> (*final(el) == *old(el)),
{
    match el.phase {
        Phase::Voting => {}
        _ => return Err(BallotError::WrongPhase),
    }
    if !is_registered {
        return Err(BallotError::NotRegistered);
    }
    if has_voted {
        return Err(BallotError::AlreadyVoted);
    }
    if el.voted_count >= el.registered_count {
        return Err(BallotError::Overflow);
    }

    match choice {
        Choice::Blank => {
            el.blank_votes = el.blank_votes + 1;
        }
        Choice::Candidate(0) => {
            el.c0_votes = el.c0_votes + 1;
        }
        Choice::Candidate(1) => {
            if el.num_candidates < 2 {
                return Err(BallotError::InvalidCandidate);
            }
            el.c1_votes = el.c1_votes + 1;
        }
        Choice::Candidate(2) => {
            if el.num_candidates < 3 {
                return Err(BallotError::InvalidCandidate);
            }
            el.c2_votes = el.c2_votes + 1;
        }
        Choice::Candidate(_) => {
            return Err(BallotError::InvalidCandidate);
        }
    }

    el.voted_count = el.voted_count + 1;
    el.total_ballots = el.total_ballots + 1;
    Ok(())
}

/// Frontera de Confianza (Trusted Computing Base - TCB):
/// Verus asume este contrato; su implementación real (SHA-256 + SQLite + JWT)
/// se valida mediante tests empíricos de integración en `verivote-server`.
#[verifier::external_body]
pub fn trusted_audit_seal(total_ballots: u64) -> (seal_valid: bool)
    ensures
        seal_valid == true,
{
    let _ = total_ballots;
    true
}

fn main() {}

} // verus!
