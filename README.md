# leyes-pe

Auditoría formal de legislación peruana en **Lean 4.36.0** (`decide +kernel`, cero `native_decide`, cero `sorry`) sobre textos consolidados oficiales obtenidos directamente de MINJUSDH SPIJ, combinada con un CI legislativo en vivo sobre la API SPLey v3.5.0 del Congreso del Perú y lectura profunda de 3 familias independientes de modelos. Proyecto de [Crafter Research](https://crafter.ing), Lima.

## Resultados de `pe-v2-full` (snapshot 2026-12-10)

| Métrica | Valor |
|---|---:|
| Normas modeladas en Lean 4 | 85 (82 vigentes, 3 derogadas) |
| Artículos modelados | 10,980 (10,343 vigentes, 637 derogados) |
| Referencias cruzadas probadas vivas (`decide +kernel`) | 2,802 |
| Inconsistencias certificadas con `Evidence` en Lean 4 | 165 |
| Hallazgos lógicos/jurídicos verificados (3 familias de modelos) | 14 (100% citas literales en SPIJ) |
| Teoremas Lean auditados (`py/audit_axioms.py`) | 453 / 453 (0 `native_decide`, 0 `sorry`) |
| Oráculo de mutación (`py/mutate_test.py`) | 9 positivos probados + 4 negativos rechazados |
| Proyectos de Ley 2026 escaneados en vivo (SPLey v3.5.0) | 19 (11 con observaciones) |

## Hallazgos críticos destacados

1. **Multa matemáticamente imposible en `LEY-32069` Arts. 89.2 y 89.3 (`PeLaw.Logic.ley32069_art89_2_unsat_range` / `ley32069_art89_3_mype_unsat_range`):** para contratos en `(8 UIT, 10 UIT)` el tope del 10% es menor que el piso obligatorio de 1 UIT; para MYPES (tope 8%) el tramo imposible abarca `(8 UIT, 12.5 UIT)`.
2. **Tope de multa coercitiva 10x superior a la ley en `DS-016-2024-JUS` Art. 130.2 vs `LEY-29733` Art. 40 (`PeLaw.Logic.ds016_art130_exceeds_ley29733_art40`):** la Ley 29733 fija un techo de 10 UIT, pero su Reglamento autoriza duplicaciones sucesivas hasta 100 UIT.
3. **Remisión imposible en `DS-016-2024-JUS` Art. 66.5:** el numeral 66.5 cita literalmente al `"párrafo 65.1 del presente artículo"` y contradice el plazo de 3 días del 66.4 con `"de inmediato"`.
4. **TUO LPAG 2026 (`D.S. N.° 006-2026-JUS`) rompió citas de `LEY-32069` Arts. 93 y 100:** la derogación expresa del `D.S. N.° 004-2019-JUS` (28 abr 2026) restauró la numeración hasta el Art. 244 (Prescripción volvió al Art. 233), dejando inexistente la referencia al Art. 252.
5. **Remisiones a artículos derogados en códigos vigentes:** Código Civil Art. 549 inc. 4 -> Art. 580 (derogado D.L. 1384); TUO LPAG 2026 Art. 194 -> CPC Art. 713 (derogado); CPC Arts. 478 y 491 -> Art. 471 (derogado); Ley de Bancos (`LEY-26702`) Arts. 289 y 333 -> Arts. 290 y 332 (derogados); Ley Concursal (`LEY-27809`) Arts. 74 y 105 -> Art. 34 (derogado).
6. **Constitución de 1979 aún citada en códigos vigentes:** `DL-654` (Código de Ejecución Penal) Arts. TP-I y 114 y `DL-635` (Código Penal) citan los Arts. 233, 234 y 285 de la Constitución de 1979 (la de 1993 tiene 206 artículos).
7. **Ley de IA (`LEY-31814` Art. 3 a/c):** definición circular entre `"Inteligencia artificial"` y `"Tecnologías emergentes"`, y `DS-115-2025-PCM` Art. 3 citando al derogado `D.S. 004-2019-JUS`.
8. **48 menciones vigentes a entidades extintas/renombradas:** `PROMUDEH` (15), `Consejo Nacional de la Magistratura` (14), `CONASEV` (12), `CONAM` (5), `OSCE` (2), más `Tribunal de Contrataciones del Estado` dentro de los Arts. 74 y 75 de la propia `LEY-32069`.
9. **CI del Congreso (SPLey v3.5.0 en vivo):** `14857/2025-CR` (Nueva Ley General de Educación) cita a la derogada `Ley N.° 30225`; `00001-2026-2031-CR` cita `CONASEV` y la derogada `Ley de Contrataciones del Estado`.

Nota: los teoremas certifican hechos estructurales, aritméticos y textuales verificables sobre el snapshot oficial de SPIJ; no constituyen dictamen ni asesoría legal.

## Reproducción completa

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
python3 py/build_viz.py
python3 py/build_web.py
python3 py/check_docs.py
```
