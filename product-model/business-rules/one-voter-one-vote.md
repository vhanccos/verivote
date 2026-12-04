---
appliesTo:
  - type: entity
    id: ballot
    effect: creates
permits:
  - actors: [voter]
    when:
      - { entity: voter, fact: Has voted, is: false }
---

# Only a voter who has not yet voted may cast a ballot

Garantiza el invariante formal 1 votante = 1 voto: ningún ciudadano puede emitir más de una boleta por elección.
