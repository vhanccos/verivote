---
kind: person
acts: external
relations:
  - entity: ballot
    verb: casts
    cardinality: one-to-many
---

# Voter

Ciudadano habilitado en el padrón electoral que obtiene un token OIDC y emite un único voto por elección.

## Information kept

- **Voter ID** — identificador único del ciudadano en el padrón
- **Has voted** — indicador de si el votante ya ejerció su sufragio en la elección activa
