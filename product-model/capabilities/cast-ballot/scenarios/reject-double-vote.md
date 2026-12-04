---
kind: edge
routes:
  web: Web
steps:
  - text: The Voter attempts to submit a second choice after already voting
    kind: actor
    actor: voter
    entities:
      - { entity: voter, effect: reads, facts: [Has voted] }
    contexts:
      web:
        place: web-portal::voter-booth
  - text: The Product rejects the request and leaves totals unchanged
    kind: condition
    actor: voter
    entities:
      - { entity: election, effect: reads, facts: [Total ballots] }
    contexts:
      web:
        place: web-portal::voter-booth
---

# Reject duplicate vote attempt

## Trigger

A Voter whose Has voted flag is already true attempts to cast another vote.

## Outcome

The request fails with an AlreadyVoted error and Total ballots remains invariant.
