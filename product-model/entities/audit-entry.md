# Audit Entry

Registro público e inmutable dentro del libro de auditoría encadenado por hashes y árbol de Merkle.

## Information kept

- **Block index** — posición secuencial del registro en la cadena de auditoría
- **Previous hash** — hash del bloque inmediatamente anterior
- **Receipt hash** — hash del voto contabilizado en este bloque
- **Merkle root** — raíz criptográfica actual del árbol de Merkle de la elección
