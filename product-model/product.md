---
id: verivote
summary: Plataforma de votación electrónica auditable con núcleo de reglas electorales formalmente verificado en Rust/Verus y cadena de auditoría Merkle.
category: civic-tech
tags:
  - electronic-voting
  - formal-verification
  - verus
  - merkle-audit
authors:
  - name: VeriVote Engineering Team
license: MIT
languages:
  - es
  - en
---

# VeriVote

Plataforma de votación electrónica auditable diseñada mediante Proof-Driven Development (PDD-Kit), que separa un núcleo electoral formalmente demostrado con Verus/Z3 de una frontera de confianza empíricamente probada para persistencia SQLite, autenticación OIDC/JWT, árbol de Merkle e interfaz web.

## Intent

Garantizar matemáticamente que cada votante empadronado emite como máximo un voto válido durante la fase de votación, que el escrutinio conserva exactamente todas las boletas emitidas y que cualquier ciudadano o auditor puede verificar la inclusión de su recibo criptográfico sin comprometer el secreto del sufragio.
