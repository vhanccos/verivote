---
appliesTo:
  - type: entity
    id: election
    effect: changes
    contexts:
      - { place: web-portal::electoral-admin }
permits:
  - actors: [admin]
---

# Only an admin may advance election phases

Restringe las transiciones de ciclo de vida exclusivamente a la autoridad electoral.
