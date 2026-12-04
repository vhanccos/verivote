#set page(
  paper: "a4",
  margin: (x: 2.1cm, y: 2.2cm),
  numbering: "1 / 1",
  header: context {
    if counter(page).get().first() > 1 [
      #set text(size: 8.5pt, fill: rgb("#475569"))
      VeriVote — Desarrollo mediante Proof-Driven Development (PDD-Kit)
      #h(1fr)
      Ingeniería de Software
    ]
  },
)
#set text(font: "Liberation Sans", size: 9.8pt, lang: "es", fill: rgb("#0f172a"))
#set par(justify: true, leading: 0.62em)
#set heading(numbering: "1.1")

#show heading.where(level: 1): it => {
  v(0.9em)
  text(size: 12.5pt, weight: "bold", fill: rgb("#1e3a5f"))[#it]
  v(0.25em)
}

#show heading.where(level: 2): it => {
  v(0.6em)
  text(size: 10.5pt, weight: "bold", fill: rgb("#1e3a5f"))[#it]
  v(0.2em)
}

// Portada / Encabezado Académico
#block(
  width: 100%,
  fill: rgb("#f8fafc"),
  stroke: (left: 3pt + rgb("#1e3a5f"), rest: 0.6pt + rgb("#cbd5e1")),
  inset: 14pt,
  radius: 3pt,
)[
  #text(size: 8.5pt, weight: "bold", fill: rgb("#2563eb"))[
    INFORME TÉCNICO DE DESARROLLO · INGENIERÍA DE SOFTWARE
  ]
  #v(0.35em)
  #text(size: 16pt, weight: "bold", fill: rgb("#0f172a"))[
    Desarrollo de un Sistema de Votación Electrónica Auditable (VeriVote) mediante Proof-Driven Development (PDD-Kit)
  ]
  #v(0.45em)
  #text(size: 9.5pt, fill: rgb("#475569"))[
    Documentación integral del ciclo PDD-Kit, especificación formal en Rust/Verus + Z3, mutation testing de contratos, fronteras de confianza (TCB) y arquitectura full-stack auditable.
  ]
]

#v(0.8em)

= Resumen Ejecutivo
El presente informe documenta el proceso completo de ingeniería seguido para construir *VeriVote*, una plataforma de votación electrónica auditable desarrollada bajo el paradigma *Proof-Driven Development* (PDD) propuesto por Microsoft Research y GitHub Next @lavaee2026pdd. Frente al problema moderno de escala en la revisión humana de código generado por agentes de inteligencia artificial, PDD-Kit traslada la validación humana desde la lectura línea por línea hacia la aprobación de la *intención formalizada*, delegando a un verificador determinista (*Verus* y el solver SMT *Z3*) la demostración matemática de que el núcleo crítico satisface las especificaciones para *todas* las entradas posibles @lattuada2023verus @demoura2008z3.

Como resultado tangible y verificable, el núcleo electoral de *VeriVote* (`crates/verivote-core/src/verified_core.rs`) alcanzó *9 funciones verificadas y 0 errores* en Verus, superó *4 pruebas reales de mutación* (100% de rechazo ante violaciones inyectadas) y se integró con una frontera de confianza empíricamente probada en Rust (`Axum` + `SQLite/sqlx` + `JWT HS256` + `Merkle Tree SHA-256`) y un portal web multi-vista en React.

= Problemática Abordada y Fundamento del Paradigma PDD

== Limitaciones de la Revisión Tradicional, SDD y TDD con Agentes de IA
Los agentes de programación actuales generan funcionalidades completas que abarcan miles de líneas de código en una sola sesión. En este contexto, revisar manualmente cada línea del código generado resulta inviable. Aunque muchos equipos han adoptado flujos basados en planes (*Spec-Driven Development*, SDD) o baterías de pruebas (*Test-Driven Development*, TDD), estos enfoques presentan una brecha crítica: el agente puede desviarse sutilmente de la intención original y redactar pruebas unitarias que validan *lo que construyó*, no *lo que se le pidió* @lavaee2026pdd.

En un dominio de alta criticidad como la *votación electrónica*, una falla lógica aislada —como permitir doble sufragio por condición de carrera, aceptar votos fuera de la ventana electoral o perder consistencia en el conteo— invalida todo el proceso. La verificación formal resuelve esta brecha al sustituir el muestreo finito de casos de prueba por demostraciones deductivas sobre todo el dominio matemático de entrada @clarke2018model.

#figure(
  table(
    columns: (1.2fr, 1.8fr, 1.5fr),
    inset: 7pt,
    stroke: 0.6pt + rgb("#cbd5e1"),
    fill: (x, y) => if y == 0 { rgb("#e9eef5") } else { white },
    [*Enfoque*], [*Mecanismo que valida el código*], [*Garantía en sistemas críticos*],
    [Spec-Driven (SDD)], [Ninguno: el plan es solo documentación orientativa], [Riesgo alto de deriva (*drift*)],
    [Test-Driven (TDD)], [Casos de prueba finitos elegidos por autor/agente], [Cubre ejemplos, no todo el dominio],
    [Auto-revisión LLM], [Otro modelo probabilístico inspecciona el código], [No determinista; sesgo compartido],
    [*Proof-Driven (PDD)*], [*Verus + Z3 prueban el contrato; tests cubren la TCB*], [*Determinista para toda entrada válida*],
  ),
  caption: [Comparativa de paradigmas de aseguramiento frente a código generado por agentes @lavaee2026pdd.],
)

== Arquitectura Conceptual: Núcleo Formal y Frontera de Confianza (TCB)
PDD-Kit distingue explícitamente dos regiones en todo sistema real @lavaee2026pdd:
1. *Verificación Formal:* Reglas de negocio, máquinas de estado e invariantes puros expresados en contratos `requires` / `ensures` sobre Rust y comprobados estáticamente por Verus + Z3.
2. *Verificación Empírica (Frontera de Confianza / TCB):* Componentes que interactúan con el mundo externo o librerías opacas al verificador (consultas SQL, firma criptográfica, red HTTP, reloj del sistema e interfaz de usuario), aislados tras contratos asumidos (`#[verifier::external_body]`) y cubiertos mediante pruebas de integración deterministas.

#figure(
  image("/diagrams/diagram-pdd-pipeline.svg", width: 100%),
  caption: [Flujo Proof-Driven Development de 5 etapas ejecutado en VeriVote (generado con *Diagram-Design*).],
)

= Proceso de Desarrollo con PDD-Kit y Evidencias por Etapa

Siguiendo la metodología oficial de PDD-Kit (`pdd-map`, `pdd-ideate`, `pdd-verify`), el desarrollo de *VeriVote* se documentó mediante evidencia reproducible almacenada en `evidence/`.

== Etapa 1: Inicialización y Modelado de Intención (`product-model/`)
Se ejecutó `npx pdd-toolkit install --providers gemini --scope project --yes --orchestrate on` instalando las habilidades `pdd-map`, `pdd-ideate` y `pdd-verify`. Posteriormente, se estructuró la intención completa del producto bajo el esquema 11 de PDD-Kit en `product-model/`:
- *Actores y Entidades:* `voter` (external person), `admin` (external person), `auditor` (external person), `election` (con 5 estados formales), `ballot` y `audit-entry`.
- *Superficies e Interfaces:* Interfaz `web-portal` dividida en tres experiencias de acceso diferenciado (`public-audit` pública, `voter-booth` autenticada y `electoral-admin` restringida).
- *Capacidades y Reglas de Negocio:* `create-election`, `register-voter`, `advance-election-phase`, `cast-ballot` (incluyendo escenario límite `reject-double-vote`) y `verify-audit-receipt`, gobernadas por reglas explícitas (`one-voter-one-vote`, `only-admin-advances-phase`, `voter-updates-totals-in-booth` y `ballot-conservation`).

*Evidencia (`evidence/01-pdd-lint.txt`):* La ejecución de `npx pdd-toolkit lint` concluyó con *0 errores y 0 advertencias*: `Product Model structure is sound.`

== Etapa 2: Especificación Formal en Verus y Resolución de Ambigüedades
Siguiendo el principio de resolución temprana de ambigüedades de PDD-Kit (*"both ways / if and only if"* @lavaee2026pdd), el contrato de emisión de voto `cast_vote_verified` en `crates/verivote-core/src/verified_core.rs` no se limitó a una implicación simple (que podría satisfacerse rechazando a todos los votantes), sino que estableció una *equivalencia lógica bicondicional* (`<==>`):

```rust
pub open spec fn inv(&self) -> bool {
    &&& (1 <= self.num_candidates && self.num_candidates <= 3)
    &&& (self.c0_votes as int + self.c1_votes as int + self.c2_votes as int
         + self.blank_votes as int == self.total_ballots as int)
    &&& (self.total_ballots == self.voted_count)
    &&& (self.voted_count <= self.registered_count)
}

// Contrato bicondicional en cast_vote_verified:
ensures
    final(el).inv(),
    (old(el).phase == Phase::Voting && is_registered && !has_voted
     && old(el).voted_count < old(el).registered_count
     && VerifiedElection::spec_choice_valid(choice, old(el).num_candidates)
    ) <==> (res is Ok),
    res is Err ==> (*final(el) == *old(el)),
```

La cláusula `final(el).inv()` asegura la *conservación de boletas* y la relación *1 votante = 1 voto*, mientras que `res is Err ==> (*final(el) == *old(el))` garantiza atomicidad absoluta ante cualquier rechazo.

#figure(
  image("/diagrams/diagram-election-fsm.svg", width: 100%),
  caption: [Máquina de estados del ciclo electoral en VeriVote con guardas formales verificadas (generado con *Diagram-Design*).],
)

== Etapa 3: Verificación Matemática con Verus + Z3
Se ejecutó el verificador nativo (`Verus 0.2026.11.29` sobre `rustc 1.100.0` y `Z3 4.16.0`) directamente sobre `crates/verivote-core/src/verified_core.rs`.

*Evidencia (`evidence/03-verus-proof.txt`):*
`verification results:: 9 verified, 0 errors`

Todas las funciones (`new_election`, `register_voter`, `advance_phase`, `cast_vote_verified`, especificaciones auxiliares y envoltorios TCB) quedaron demostradas matemáticamente para todo el espacio de estados e inputs posibles.

== Etapa 4: Mutation Testing de Especificaciones (Anti-"Vibe Verification")
Como advierte Microsoft Research, una prueba formal puede pasar trivialmente si la especificación es demasiado débil (*vibe verification*) @lavaee2026pdd. Para comprobar que cada cláusula `ensures` restringe efectivamente el código, se generaron *4 mutantes controlados* inyectando un bug crítico por cláusula y ejecutando Verus sobre cada copia:

#figure(
  {
    set text(size: 8.4pt)
    table(
      columns: (1.55fr, 1.45fr, 0.65fr, 1.45fr),
      inset: 6pt,
      stroke: 0.6pt + rgb("#cbd5e1"),
      fill: (x, y) => if y == 0 { rgb("#e9eef5") } else { white },
      [*ID Mutante*], [*Bug Inyectado en el Código*], [*Resultado*], [*Diagnóstico Real de Verus + Z3*],
      [`M1_allow_double_vote`], [Omite comprobación de `has_voted` en `cast_vote_verified`], [Rechazado], [`8 verified, 1 errors: postcondition not satisfied`],
      [`M2_allow_vote_in_draft`], [Permite emitir boleta durante fase `Draft`], [Rechazado], [`8 verified, 1 errors: postcondition not satisfied`],
      [`M3_break_ballot_conservation`], [Suma `+2` a `blank_votes` por un solo voto emitido], [Rechazado], [`8 verified, 1 errors: postcondition not satisfied (inv)`],
      [`M4_allow_phase_rollback`], [Permite transición inversa `Audited -> Draft`], [Rechazado], [`8 verified, 1 errors: postcondition not satisfied`],
    )
  },
  caption: [Resultados reales de *Mutation Testing* sobre `verified_core.rs` (`evidence/04-verus-mutations.txt`).],
)

= Arquitectura Full-Stack e Integración en la Frontera de Confianza

*VeriVote* materializa una arquitectura desacoplada en tres capas donde la Frontera de Confianza (TCB) envuelve al núcleo verificado sin diluir sus invariantes.

#figure(
  image("/diagrams/verivote-architecture.png", width: 82%),
  caption: [Arquitectura general de VeriVote destacando la Frontera de Confianza y el Núcleo Verus (generado con *Archify*).],
)

== Componentes de la Frontera de Confianza (`verivote-server` y `frontend/`)
1. *Persistencia Transaccional ACID (`crates/verivote-server/src/db.rs`):* Base de datos `SQLite` gestionada mediante `sqlx` con tablas relacionales (`elections`, `candidates`, `voters`, `audit_ledger`) e integridad referencial. Cada voto ejecuta una transacción atómica tras superar la validación del núcleo.
2. *Autenticación Desacoplada OIDC/JWT (`src/auth.rs`):* Emisión y validación de tokens `JWT HS256` (`jsonwebtoken`) @jones2015jwt con roles diferenciados (`Voter` vinculado a una elección y `Admin` para la autoridad electoral).
3. *Árbol de Merkle Binario y Hash-Chain (`src/merkle.rs`):* Cada voto emitido calcula un recibo `SHA-256` encadenado al bloque previo y recalcula la raíz de Merkle de la elección @merkle1987digital. El endpoint `/api/elections/:id/audit/verify/:receipt` entrega la prueba logarítmica de hermanos (*inclusion proof*) para auditoría pública independiente.
4. *API REST y Tiempo Real (`src/routes.rs`):* Servidor `Axum` con gestión multi-elección, padrón electoral, máquina de fases y canal *Server-Sent Events* (`/api/events`) para refrescar resultados en vivo.
5. *Frontend Multi-Vista (`frontend/`):* Aplicación SPA en React, TypeScript y React Router diseñada bajo lineamientos de accesibilidad WCAG AA y estilo suizo institucional (*Portal Electoral*, *Cabina de Votación*, *Centro de Auditoría Merkle*, *Consola de Autoridad* y *Explorador Verus & PDD-Kit*).

== Resultados de Verificación Empírica en la Frontera de Confianza
La suite `cargo test` ejecutada sobre el workspace completo validó tanto las propiedades del dominio en Rust estándar (`verivote-core`) como las integraciones reales en la frontera de confianza (`verivote-server`):
#block[
  #set par(justify: false)
  - *`verivote-core`:* `2 passed; 0 failed` (`test_pdd_invariants_and_unique_vote`, `test_strict_lifecycle_and_refusals`).
  - *`verivote-server`:* `3 passed; 0 failed` (`test_jwt_auth_trusted_boundary`, `test_merkle_tree_inclusion_and_tamper_detection`, `test_end_to_end_sqlite_vote_and_double_vote_rejection` sobre SQLite en memoria y router Axum completo).
  - *Frontend (`vite build`):* `1585 modules transformed`, 0 errores de TypeScript.
]

= Conclusiones
El desarrollo de *VeriVote* evidencia el valor práctico del paradigma *Proof-Driven Development* en ingeniería de software moderna: permite delegar a agentes de programación la construcción rápida de sistemas complejos multi-capa manteniendo garantías matemáticas irrefutables en las reglas de negocio críticas. La combinación de *PDD-Kit* para capturar la intención, *Verus + Z3* para demostrar invariantes y rechazar mutantes, y pruebas empíricas rigurosas sobre *SQLite*, *JWT* y árboles de *Merkle* conforma un modelo auditable, reproducible y apto para entornos reales de alta exigencia.

#bibliography("refs.bib", style: "ieee")
