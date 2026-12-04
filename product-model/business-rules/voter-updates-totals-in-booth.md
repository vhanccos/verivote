---
appliesTo:
  - type: entity
    id: election
    effect: changes
    contexts:
      - { place: web-portal::voter-booth }
permits:
  - actors: [voter]
---

# Only an authenticated voter may update ballot totals in the booth

Autoriza al votante a incrementar el conteo total únicamente a través de la cabina de votación verificada.
