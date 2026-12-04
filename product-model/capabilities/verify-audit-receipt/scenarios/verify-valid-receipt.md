---
kind: primary
routes:
  web: Web
steps:
  - text: The Auditor enters a SHA-256 receipt hash
    kind: actor
    actor: auditor
    entities: []
    contexts:
      web:
        place: web-portal::public-audit
  - text: The Product inspects the ledger and verifies the Merkle inclusion proof
    kind: product
    actor: auditor
    entities:
      - { entity: audit-entry, effect: reads, facts: [Block index, Previous hash, Receipt hash, Merkle root] }
    contexts:
      web:
        place: web-portal::public-audit
---

# Verify receipt inclusion in audit ledger

## Trigger

An Auditor submits a receipt hash on the Public Audit portal.

## Outcome

The Product confirms block inclusion, Hash-Chain continuity, and Merkle root match.
