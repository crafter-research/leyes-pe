<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/mark-dark.svg">
  <img alt="leyes-pe" src="brand/mark-light.svg" width="56">
</picture>

# leyes-pe

Verificación formal de legislación peruana en Lean 4 sobre MINJUSDH SPIJ y monitor legislativo sobre SPLey del Congreso.

[![web](https://img.shields.io/badge/web-leyes--pe.crafter.ing-9e2a2b?style=flat-square&labelColor=141413)](https://leyes-pe.crafter.ing)
[![verify](https://github.com/crafter-research/leyes-pe/actions/workflows/verify.yml/badge.svg)](https://github.com/crafter-research/leyes-pe/actions/workflows/verify.yml)
[![lean](https://img.shields.io/badge/lean_4.36-371_theorems-1b5e4a?style=flat-square&labelColor=141413)](lean/PeLaw.lean)
[![spij](https://img.shields.io/badge/SPIJ-85_normas_%C2%B7_11029_arts-9a6324?style=flat-square&labelColor=141413)](data/manifest.json)
[![release](https://img.shields.io/badge/dataset-v0.2.0-141413?style=flat-square&labelColor=141413)](https://github.com/crafter-research/leyes-pe/releases/tag/v0.2.0)

</div>

Auditoría normativa reproducible de [Crafter Research](https://crafter.ing) (Lima). Modela textos consolidados oficiales del SPIJ como estructuras verificables en el kernel de Lean 4 (`decide +kernel` + `omega`, cero `native_decide`, cero `sorry`), cruza referencias vigentes y derogadas, y escanea en vivo proyectos de ley del Congreso vía SPLey v3.5.0.

- **Observatorio público**: [leyes-pe.crafter.ing](https://leyes-pe.crafter.ing) ([plano de 11,029 artículos](https://leyes-pe.crafter.ing/mapa), [monitor del Congreso 2026-2031](https://leyes-pe.crafter.ing/congreso), [mapa del Congreso](https://leyes-pe.crafter.ing/congreso/mapa), [linter legislativo en el navegador](https://leyes-pe.crafter.ing/lint), [feed RSS del Congreso](https://leyes-pe.crafter.ing/congreso/feed.xml), [llms.txt](https://leyes-pe.crafter.ing/llms.txt))
- **Datos abiertos**: [Release v0.2.0](https://github.com/crafter-research/leyes-pe/releases/tag/v0.2.0) con `leyes-pe-articulos.jsonl` (11,029 artículos del SPIJ listos para RAG y embeddings), `leyes-pe-congreso-2026.jsonl` (1,155 expedientes), `leyes-pe-hallazgos.jsonl` y `SHA256SUMS.txt` (`python3 py/export_dataset.py`)
- **Verificación continua**: [GitHub Actions `verify.yml`](https://github.com/crafter-research/leyes-pe/actions/workflows/verify.yml) recompila con `lake build`, audita los 371 teoremas (0 `sorry`, 0 `native_decide`), corre el oráculo de mutación y bloquea la deriva del sitio; cada teorema citado en la web enlaza a su línea exacta (`#L…`) en GitHub
- **Preregistro y citación**: [`PREREG.md`](PREREG.md) · [`CITATION.cff`](CITATION.cff)
- **Snapshot oficial**: [`data/manifest.json`](data/manifest.json) (85 normas de MINJUSDH SPIJ con SHA-256, corte 2026-12-10)
- **Aviso legal**: los teoremas certifican hechos estructurales, aritméticos y textuales sobre el snapshot oficial; no constituyen dictamen ni asesoría legal

## Cifras verificadas (`pe-v2-full`, 2026-12-10)

| Métrica | Valor |
|---|---:|
| Normas modeladas en Lean 4 | 85 (82 vigentes, 3 derogadas) |
| Artículos modelados | 11,029 (10,388 vigentes, 641 derogados) |
| Referencias cruzadas probadas vivas (`decide +kernel`) | 2,817 |
| Inconsistencias certificadas con `Evidence` en Lean 4 | 122 |
| Hallazgos lógicos/jurídicos verificados (3 familias de modelos) | 14 (100% citas literales en SPIJ) |
| Teoremas Lean auditados (`py/audit_axioms.py`) | 371 / 371 (0 `native_decide`, 0 `sorry`) |
| Hallazgos publicados en la web | 93 (14 de lectura profunda + 79 automáticos; 43 señales retenidas, todas por el documento parcial del Código Penal `H682692` en el SPIJ) |
| Oráculo de mutación (`py/mutate_test.py`) | 9 positivos probados + 4 negativos rechazados |
| Proyectos de Ley 2026-2031 escaneados en vivo (SPLey v3.5.0) | 102 activos de alto impacto (de 1,155 bicamerales; 17 choques verificados) |

## Hallazgos críticos

- **Multa imposible (`LEY-32069` Arts. 89.2 y 89.3):** para contratos en `(8 UIT, 10 UIT)` el tope del 10 % es menor que el piso obligatorio de 1 UIT; en MYPE (tope 8 %) el tramo imposible abarca `(8 UIT, 12.5 UIT)`. Probado formalmente en [`PeLaw.Logic`](lean/PeLaw/Logic.lean).
- **Tope coercitivo 10x por encima de la ley (`DS-016-2024-JUS` Art. 130.2 vs `LEY-29733` Art. 40):** la ley fija un techo de 10 UIT y el reglamento autoriza duplicaciones hasta 100 UIT (`PeLaw.Logic.ds016_art130_exceeds_ley29733_art40`).
- **Remisión imposible (`DS-016-2024-JUS` Art. 66.5):** cita literalmente al `"párrafo 65.1 del presente artículo"` y contradice el plazo de 3 días del 66.4 con `"de inmediato"`.
- **Rotura por el TUO LPAG 2026 (`D.S. N.° 006-2026-JUS`):** la derogación del `D.S. N.° 004-2019-JUS` (28 abr 2026) restauró la numeración hasta el Art. 244 (prescripción en el Art. 233), dejando rotas las citas al Art. 252 en `LEY-32069` Arts. 93 y 100.
- **Artículos derogados aún citados:** Código Civil Art. 549 inc. 4 -> Art. 580 (derogado D.L. 1384); TUO LPAG 2026 Art. 194 -> CPC Art. 713; CPC Arts. 478 y 491 -> Art. 471; Ley de Bancos Arts. 289 y 333 -> Arts. 290 y 332; Ley Concursal Arts. 74 y 105 -> Art. 34.
- **Constitución de 1979 en códigos vigentes:** `DL-654` (Arts. TP-I y 114) y `DL-635` citan los Arts. 233, 234 y 285 de la Constitución de 1979 (la de 1993 tiene 206 artículos).
- **Ley de IA (`LEY-31814` Art. 3 a/c):** definición circular entre `"Inteligencia artificial"` y `"Tecnologías emergentes"`, y `DS-115-2025-PCM` Art. 3 citando al derogado `D.S. 004-2019-JUS`.
- **Entidades reemplazadas (48 menciones):** `PROMUDEH` (15), `Consejo Nacional de la Magistratura` (14), `CONASEV` (12), `CONAM` (5), `OSCE` (2), y `"Tribunal de Contrataciones del Estado"` en `LEY-32069` Arts. 74 y 75.
- **Monitor del Congreso bicameral 2026-2031 (`/congreso`, SPLey v3.5.0):** 102 expedientes de alto impacto (de 1,155 totales en Diputados, Senado y Congreso) y 17 choques verificados palabra por palabra contra la Constitución y el SPIJ, destacando la **Ley MAPE (`00040-2026-2031-S`, Agenda del Pleno del Senado)** cuyo Art. 307-A párrafo 2 tipifica la minería sin requisito de ilicitud, **Medicamentos (`00184-2026-2031-CD`, acuerdo `2/2`)** frente al Art. 62 de la Constitución, **EPM (`00721-2026-2031-CD`)** con iniciativa de gasto (Art. 79) e intervalos superpuestos en 40,000 y 100,000 conexiones, y la colisión cruzada entre **`00019`** y **`00410`** sobre el literal i) del Art. 60 de la LOGR (`Ley 27867`).

## Run

Requiere Python 3.11+ (solo librería estándar) y Lean 4.36.0 (`elan`).

```sh
python3 py/fetch_spij.py
python3 py/parse_spij.py
python3 py/extract_refs.py
python3 py/checks.py
python3 py/gen_lean.py
(cd lean && lake build)
python3 py/audit_axioms.py
python3 py/mutate_test.py
python3 py/congreso_ci.py
python3 py/build_web.py
python3 py/check_docs.py
python3 py/export_dataset.py --out /tmp/leyes-pe-release-v0.2.0
```

Linter de una norma o proyecto de ley: en el navegador, sin servidor, en [leyes-pe.crafter.ing/lint](https://leyes-pe.crafter.ing/lint) (índice estático `web/lint-index.json` generado por `py/build_web.py`), o desde la terminal con el CLI `leyes-pe` (100 % offline, JSON automático sin TTY, exit code `2` en hallazgos críticos para CI y `skills/leyes-pe/SKILL.md` para agentes):

```sh
# Sin clonar el repo (vía uvx)
uvx --from git+https://github.com/crafter-research/leyes-pe leyes-pe lint --preset ley-32069
uvx --from git+https://github.com/crafter-research/leyes-pe leyes-pe ref DS-006-2026-JUS 252
uvx --from git+https://github.com/crafter-research/leyes-pe leyes-pe congreso --pl 00040-2026-2031-S
uvx --from git+https://github.com/crafter-research/leyes-pe leyes-pe schema

# Desde un clon limpio (sin descargar data/raw ni data/parsed)
python3 py/lint.py lint ./proyecto.txt --json
cat ./proyecto.txt | python3 py/lint.py lint -
python3 py/test_lint_cli.py
```

Manual para agentes (`npx skills add crafter-research/leyes-pe`): [`skills/leyes-pe/SKILL.md`](skills/leyes-pe/SKILL.md).

## Layout

- `catalog/pilot.json`: catálogo preregistrado de 85 normas (60 nacionales + 25 ordenanzas regionales de 13 regiones)
- `lean/PeLaw/`: kernel manual (`Kernel.lean`), pruebas aritméticas (`Logic.lean`) y shards generados (`Data/`, `Refs/`, `Faults/`)
- `leyes_pe/` y `pyproject.toml`: paquete instalable del CLI `leyes-pe` (`lint`, `ref`/`cite`, `congreso`, `schema`)
- `skills/leyes-pe/SKILL.md`: manual del CLI para agentes de codificación e investigación
- `py/`: descarga SPIJ, parser DOM, extractor de citas, verificador, generador Lean, auditoría de axiomas, pruebas de mutación, CI del Congreso (`congreso_ci.py` + `ocr_vision.swift`), CLI y tests (`lint.py`, `test_lint_cli.py`) y generador del sitio (`build_web.py`)
- `data/`: manifiesto SHA-256, hallazgos, lectura profunda de 3 familias, salida de SPLey, reporte de axiomas, mutación y ubicaciones `theorem_locs.json`
- `web/`: sitio estático jurista-first desplegado en `https://leyes-pe.crafter.ing` (`/`, `/mapa`, `/congreso`, `/congreso/mapa`, `/lint`, `/congreso/feed.xml`)

## License

Código bajo [MIT](LICENSE). Los textos normativos oficiales del Perú son de dominio público conforme al artículo 9 del Decreto Legislativo N.° 822. Inspirado en la metodología de `lexifina/lean-us-law` (CC0-1.0) y `team-mirai/jp-law-lean`, con implementación limpia desde cero para la legislación peruana.
