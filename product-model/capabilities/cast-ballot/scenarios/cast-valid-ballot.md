---
kind: primary
routes:
  web: Web
steps:
  - text: The Voter authenticates via OIDC and selects a candidate or blank choice
    kind: actor
    actor: voter
    entities: []
    contexts:
      web:
        place: web-portal::voter-booth
  - text: The Product verifies uniqueness, increments totals, issues the receipt, and appends an immutable audit log
    kind: product
    actor: voter
    entities:
      - { entity: voter, effect: changes, facts: [Has voted] }
      - { entity: election, effect: changes, facts: [Total ballots, Blank votes] }
      - { entity: ballot, effect: creates, facts: [Candidate choice, Receipt hash] }
      - { entity: audit-entry, effect: creates, facts: [Block index, Previous hash, Receipt hash, Merkle root] }
    contexts:
      web:
        place: web-portal::voter-booth
---

# Cast unique valid ballot

## Trigger

A registered Voter who has not voted submits a selection while Voting is open.

## Outcome

Exactly one Ballot and one Audit Entry are recorded, totals conserve invariants, and a SHA-256 receipt is returned.
