# Guion de Exposición — VeriVote (Proof-Driven Development con PDD-Kit)

Duración estimada: **5 minutos**.
Orden según `recu.txt`: **Problemática $\rightarrow$ Diagrama Interactivo Archify $\rightarrow$ Demo en Vivo de la App (con rutas y credenciales exactas)**.

---

## 1. Problemática Abordada (60 segundos)
- *"Hoy los agentes de IA generan miles de líneas de código en minutos, pero la revisión manual línea por línea dejó de ser escalable."*
- *"Confiar solo en tests unitarios (TDD) deja una brecha peligrosa: el agente puede escribir tests que validan lo que implementó en lugar de lo que se le pidió, cubriendo solo ejemplos finitos."*
- *"En un sistema de **votación electrónica**, un solo bug lógico (doble voto, voto fuera de fase o descuadre en el conteo) invalida todo el proceso."*
- *"Por eso aplicamos **PDD-Kit (Proof-Driven Development)** de Microsoft Research: aprobamos la intención formal (`product-model/`) y demostramos matemáticamente con **Verus y Z3** (`9 verified, 0 errors`, `4/4` mutantes rechazados) que el núcleo cumple las reglas para todas las entradas posibles."*

---

## 2. Diagrama Interactivo General con Archify (60 segundos)
*Abrir en el navegador:* `diagrams/verivote-architecture.html`

- *"En este diagrama interactivo vemos cómo VeriVote separa estrictamente dos mundos:"*
  1. **Clic en `FSM Ciclo Electoral` / `cast_vote_verified()` / `inv()`** *(abre el Semantic Passport o navega por drilldown a `verivote-lifecycle.html`)*: *"Aquí está el núcleo matemático demostrado en Verus + Z3 (`9 verified, 0 errors`, `4/4` mutantes rechazados): máquina de estados estricta, `1 votante = 1 voto` y conservación exacta de boletas. Con un clic entramos al ciclo de vida completo y volvemos con Back."*
  2. **Señalar la envolvente `Frontera de Confianza (TCB)`**: *"SQLite ACID (`sqlx`), autenticación JWT HS256, Árbol de Merkle SHA-256, servidor Axum SSE y el portal React multi-rol."*

---

## 3. Demostración de la App VeriVote en Vivo (3 minutos)

### Preparación previa (en dos terminales):
- **Terminal 1 (Backend):** `CARGO_TARGET_DIR=/tmp/verivote-target cargo run -p verivote-server` *(puerto `3001`)*
- **Terminal 2 (Frontend):** `cd frontend && npm run dev` *(puerto `5173`)*

---

### Paso A: Vista General Pública y Resultados Históricos (`/`)
- **Ruta:** `http://localhost:5173/`
- **Qué mostrar:**
  - Explicar que la plataforma se presenta como un sistema electoral real sin exponer detalles internos.
  - Mostrar los **3 procesos precargados**:
    1. *Elección Decanato de Ingeniería 2025* (**Auditada Oficialmente**, 12/15 votos, lista para consultar resultados).
    2. *Elección Consejo Universitario 2026* (**Votación Abierta**, 3/8 votos emitidos).
    3. *Consulta de Presupuesto Participativo 2026* (**Empadronamiento**).
  - Clic en **Resultados** de *Elección Decanato 2025* (`/transparencia?election=elec-decano-2025`) para mostrar el escrutinio certificado.

### Paso B: Flujo del Elector (`/elector/login` $\rightarrow$ `/elector/cabina` $\rightarrow$ `/transparencia`)
- **Ruta:** `http://localhost:5173/elector/login` (botón **Ingreso Elector**).
- **Datos a ingresar:**
  - Proceso Electoral: **`Elección Consejo Universitario 2026`**
  - Código / DNI de Elector: **`20260013`** *(Javier Mendoza Cruz — pendiente de votar; también disponibles: `20260014` a `20260025`)*
- **Qué hacer en `/elector/cabina/elec-consejo-2026`:**
  1. Seleccionar un candidato y pulsar **Confirmar y Emitir Voto Único**.
  2. Copiar el **Comprobante SHA-256** generado.
  3. **Efecto Wow:** Pulsar nuevamente **Confirmar y Emitir Voto Único** $\rightarrow$ el sistema lo rechaza (`AlreadyVoted`) garantizando 1 votante = 1 voto.
  4. Clic en **Comprobar mi voto en Transparencia** (`/transparencia`) $\rightarrow$ se verifica la inclusión del comprobante en la urna sin revelar por quién votó.
  5. Pulsar **Salir** en la barra superior.

### Paso C: Flujo de Auditoría Externa (`/auditor/login` $\rightarrow$ `/auditor/panel`)
- **Ruta:** `http://localhost:5173/auditor/login` (botón **Auditoría**).
- **Credenciales a ingresar:**
  - Usuario Auditor: **`auditor-01`**
  - Clave de Acreditación: **`AUDIT-2026`**
- **Qué hacer en `/auditor/panel`:**
  1. Seleccionar **`Elección Consejo Universitario 2026`** (o `Elección Decanato 2025` con 12 bloques).
  2. Hacer clic en **Inspeccionar** sobre el bloque recién emitido $\rightarrow$ mostrar el estado **Cadena: ÍNTEGRA**, **Merkle Proof: VÁLIDA** y la **ruta de hermanos Merkle** nivel por nivel hasta la raíz.
  3. Pulsar **Salir**.

### Paso D: Flujo de Autoridad Electoral (`/admin/login` $\rightarrow$ `/admin/consola`)
- **Ruta:** `http://localhost:5173/admin/login` (botón **Autoridad**).
- **Credenciales a ingresar:**
  - Usuario Autoridad: **`admin-onpe`**
  - PIN de Autorización: **`ADMIN-2026`**
- **Qué hacer en `/admin/consola`:**
  1. En **`Elección Consejo Universitario 2026`**: mostrar el **Escrutinio en Tiempo Real** actualizado y la tabla **Padrón Electoral** (el elector `20260004` figura como `VOTÓ`, manteniendo secreto el sentido de su voto).
  2. Cambiar el selector a **`Consulta de Presupuesto Participativo 2026`** (en fase `Registration`):
     - Empadronar nuevo ciudadano: ID **`20260009`**, Nombre **`Sofía Ramírez`** $\rightarrow$ clic en **Empadronar**.
     - Clic en **Avanzar a Siguiente Fase** $\rightarrow$ pasa de `Registration` a `Voting` siguiendo la máquina de estados verificada.
