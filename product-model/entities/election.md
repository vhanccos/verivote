---
relations:
  - entity: ballot
    verb: contains
    cardinality: one-to-many
  - entity: audit-entry
    verb: records
    cardinality: one-to-many
---

# Election

Proceso electoral con padrón, lista de candidatos, ciclo de vida estricto y contadores verificados de sufragios.

## Information kept

- **Title** — nombre oficial del proceso electoral
- **Total ballots** — cantidad total de boletas contabilizadas en la elección
- **Blank votes** — cantidad de boletas emitidas en blanco

## States

### Draft

Configuración inicial de la elección y candidatos antes de abrir el registro.

### Registration

Fase abierta para incorporar votantes al padrón electoral.

### Voting

Fase activa en la que cada votante registrado puede emitir exactamente una boleta.

### Tallied

Urna cerrada con el escrutinio consolidado e inmutable.

### Audited

Elección auditada públicamente con raíz de Merkle verificada.
