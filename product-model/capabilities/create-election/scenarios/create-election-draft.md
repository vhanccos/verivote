---
kind: primary
routes:
  web: Web
steps:
  - text: The Admin submits a new title and candidate list
    kind: actor
    actor: admin
    entities: []
    contexts:
      web:
        place: web-portal::electoral-admin
  - text: The Product creates the record in Draft with zero totals
    kind: product
    actor: admin
    entities:
      - { entity: election, effect: creates, to: Draft, facts: [Title, Total ballots, Blank votes] }
    contexts:
      web:
        place: web-portal::electoral-admin
---

# Create an election in Draft

## Trigger

The Admin initializes a new voting process from the electoral console.

## Outcome

A new Election exists in Draft state with zero ballots counted.
