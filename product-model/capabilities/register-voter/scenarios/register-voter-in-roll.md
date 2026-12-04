---
kind: primary
routes:
  web: Web
steps:
  - text: The Admin enters a citizen identifier
    kind: actor
    actor: admin
    entities: []
    contexts:
      web:
        place: web-portal::electoral-admin
  - text: The Product records the participant in the electoral roll
    kind: product
    actor: admin
    entities:
      - { entity: voter, effect: creates, facts: [Voter ID, Has voted] }
      - { entity: election, effect: reads, facts: [] }
    contexts:
      web:
        place: web-portal::electoral-admin
---

# Register voter in roll

## Trigger

The Admin adds an eligible citizen before voting opens.

## Outcome

The Voter is registered with Has voted set to false.
