---
kind: primary
routes:
  web: Web
steps:
  - text: The Admin requests advancing the lifecycle phase
    kind: actor
    actor: admin
    entities: []
    contexts:
      web:
        place: web-portal::electoral-admin
  - text: The Product transitions from Draft to Registration, then Voting, Tallied, and Audited
    kind: product
    actor: admin
    entities:
      - { entity: election, effect: changes, from: Draft, to: Registration, facts: [] }
    contexts:
      web:
        place: web-portal::electoral-admin
  - text: The Product opens voting and subsequently closes tallying and marks audited
    kind: product
    actor: admin
    entities:
      - { entity: election, effect: changes, from: Registration, to: Voting, facts: [] }
    contexts:
      web:
        place: web-portal::electoral-admin
  - text: The Product closes the voting window and completes public audit
    kind: product
    actor: admin
    entities:
      - { entity: election, effect: changes, from: Voting, to: Tallied, facts: [] }
    contexts:
      web:
        place: web-portal::electoral-admin
  - text: The Product seals the final audit state
    kind: product
    actor: admin
    entities:
      - { entity: election, effect: changes, from: Tallied, to: Audited, facts: [] }
    contexts:
      web:
        place: web-portal::electoral-admin
---

# Advance election lifecycle phases

## Trigger

The Admin steps the election forward through its strictly ordered phases.

## Outcome

The Election advances strictly one phase forward without skipping or reverting.
