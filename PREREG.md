# Preregistration: `leyes-pe` Pilot v1 (`pe-core-v1`)

- **Date:** 2026-12-10
- **Lab:** Crafter Research (Lima, Peru)
- **Oracle:** Lean 4.36.0 kernel (`decide +kernel`, strictly zero `native_decide` / `Lean.ofReduceBool`)
- **Primary source:** Official consolidated texts retrieved directly from MINJUSDH SPIJ (`https://spijwsii.minjus.gob.pe/spij-ext-back/api/detallenorma/{H-id}`), hashed with SHA-256 in `data/manifest.json`.

## Scope (fixed before running checks)

12 norms forming the core legal pilot (`catalog/pilot.json`):
- **9 norms in force:** Constitución Política del Perú (1993), Código Civil (`D.L. Nº 295`), Nuevo Código Procesal Constitucional (`Ley Nº 31307`), Ley General de Contrataciones Públicas (`Ley Nº 32069`), Reglamento de la Ley Nº 32069 (`D.S. Nº 009-2025-EF`), TUO LPAG 2026 (`D.S. Nº 006-2026-JUS`), Ley de Protección de Datos Personales (`Ley Nº 29733`), Reglamento de la Ley Nº 29733 (`D.S. Nº 016-2024-JUS`), TUO de la Ley de Transparencia (`D.S. Nº 021-2019-JUS`).
- **3 explicitly repealed norms modeled as `Status.repealed`:** `Ley Nº 30225`, `D.S. Nº 082-2019-EF` (repealed by `Ley Nº 32069`), and `D.S. Nº 004-2019-JUS` (superseded by `D.S. Nº 006-2026-JUS`).

## Claims and Non-Claims

- **Proved by Lean 4 kernel (`decide +kernel`):**
  1. Every positive cross-reference in `PeLaw/Refs.lean` resolves to an existing, in-force article (and subdivision when specified) in the parsed SPIJ tree.
  2. Every reported fault in `PeLaw/Faults.lean` satisfies its formal `Evidence.check` predicate against the official article text and parsed law structure (missing article, reference to repealed article/law, duplicate article number, skipped article number, unbalanced parentheses/quotes, or occurrence of an obsolete Peruvian public institution name).
  3. Zero theorems rely on `native_decide` / `Lean.ofReduceBool` (verified automatically by `py/audit_axioms.py`).
- **Non-claims:**
  - Formal proofs verify structural facts about the digitized SPIJ text as of the snapshot date; they do not constitute legal advice or prove that a parser never misread ambiguous prose.
  - Every finding preserves its exact verbatim quote from the SPIJ text for independent legal verification.

## Falsification & Quality Gates

1. **DOM fidelity:** Superseded historical text marked in italics before `(*)` modification notes and SPIJ editorial annotations (`(*)`, `CONCORDANCIAS:`) must be stripped from live statutory text so historical wording does not trigger false positives.
2. **Mutation oracle (`py/mutate_test.py`):** Injecting synthetic defects across every supported fault family into clean norms must yield 100% detection and compiling Lean 4 counter-proofs.
3. **Documentation parity (`py/check_docs.py`):** Every count reported in `README.md` must match `data/summary.json` and the compiled Lean modules with zero drift.
