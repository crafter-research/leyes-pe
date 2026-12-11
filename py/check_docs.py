#!/usr/bin/env python3
"""Verify that every count reported in README.md matches JSON artifacts and Lean audits."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def main() -> int:
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    summary = json.loads((ROOT / "data" / "summary.json").read_text(encoding="utf-8"))
    axioms = json.loads((ROOT / "data" / "axioms.json").read_text(encoding="utf-8"))
    mutation = json.loads((ROOT / "data" / "mutation.json").read_text(encoding="utf-8"))
    deep = json.loads((ROOT / "data" / "deep_read.json").read_text(encoding="utf-8"))
    congreso = json.loads((ROOT / "data" / "congreso_ci.json").read_text(encoding="utf-8"))
    collisions = json.loads((ROOT / "data" / "congreso_collisions.json").read_text(encoding="utf-8"))

    expected_snippets = [
        f"| Normas modeladas en Lean 4 | {summary['laws_total']} ({summary['laws_in_force']} vigentes, {summary['laws_repealed']} derogadas) |",
        f"| Artículos modelados | {summary['articles_total']:,} ({summary['articles_in_force']:,} vigentes, {summary['articles_repealed']:,} derogados) |",
        f"| Referencias cruzadas probadas vivas (`decide +kernel`) | {summary['refs_proved_live']:,} |",
        f"| Inconsistencias certificadas con `Evidence` en Lean 4 | {summary['findings_total']} |",
        f"| Hallazgos lógicos/jurídicos verificados (3 familias de modelos) | {deep['count']} (100% citas literales en SPIJ) |",
        f"| Teoremas Lean auditados (`py/audit_axioms.py`) | {axioms['theorems_verified']} / {axioms['theorems_audited']} (0 `native_decide`, 0 `sorry`) |",
        f"| Oráculo de mutación (`py/mutate_test.py`) | {mutation['positive_suite_cases']} positivos probados + {mutation['negative_suite_cases']} negativos rechazados |",
        f"| Proyectos de Ley 2026-2031 escaneados en vivo (SPLey v3.5.0) | {congreso['bills_scanned']} activos de alto impacto (de {congreso['census_2026_2031']['total']:,} bicamerales; {collisions['count']} choques verificados) |",
    ]

    failures = [snip for snip in expected_snippets if snip not in readme]
    if axioms["native_decide_used"] or axioms["sorry_used"] or axioms["forbidden_axioms_count"] != 0:
        failures.append("Axiom audit failed")
    if not mutation["passed"]:
        failures.append("Mutation suite failed")

    if failures:
        print("check_docs FAILED:")
        for f in failures:
            print("  MISSING/FAILED:", f)
        return 1

    print(f"check_docs PASSED ({len(expected_snippets)} metrics verified against JSON artifacts)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
