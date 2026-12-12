#!/usr/bin/env python3
"""Verify that every count reported in README.md matches JSON artifacts and Lean audits."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://leyes-pe.crafter.ing"
REPO = "https://github.com/crafter-research/leyes-pe"
RELEASE = "v0.2.0"


def load(rel: str):
    return json.loads((ROOT / rel).read_text(encoding="utf-8"))


def main() -> int:
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    summary = load("data/summary.json")
    axioms = load("data/axioms.json")
    mutation = load("data/mutation.json")
    deep = load("data/deep_read.json")
    congreso = load("data/congreso_ci.json")
    collisions = load("data/congreso_collisions.json")
    census = congreso["census_2026_2031"]["total"]
    web_stats = load("web/data.json")["stats"] if (ROOT / "web" / "data.json").exists() else None

    expected_snippets = [
        f"| Normas modeladas en Lean 4 | {summary['laws_total']} ({summary['laws_in_force']} vigentes, {summary['laws_repealed']} derogadas) |",
        f"| Artículos modelados | {summary['articles_total']:,} ({summary['articles_in_force']:,} vigentes, {summary['articles_repealed']:,} derogados) |",
        f"| Referencias cruzadas probadas vivas (`decide +kernel`) | {summary['refs_proved_live']:,} |",
        f"| Inconsistencias certificadas con `Evidence` en Lean 4 | {summary['findings_total']} |",
        f"| Hallazgos lógicos/jurídicos verificados (3 familias de modelos) | {deep['count']} (100% citas literales en SPIJ) |",
        f"| Teoremas Lean auditados (`py/audit_axioms.py`) | {axioms['theorems_verified']} / {axioms['theorems_audited']} (0 `native_decide`, 0 `sorry`) |",
        f"| Oráculo de mutación (`py/mutate_test.py`) | {mutation['positive_suite_cases']} positivos probados + {mutation['negative_suite_cases']} negativos rechazados |",
        f"| Proyectos de Ley 2026-2031 escaneados en vivo (SPLey v3.5.0) | {congreso['bills_scanned']} activos de alto impacto (de {census:,} bicamerales; {collisions['count']} choques verificados) |",
        f"badge/lean_4.36-{axioms['theorems_audited']}_theorems-",
        f"badge/SPIJ-{summary['laws_total']}_normas_%C2%B7_{summary['articles_total']}_arts-",
        f"[plano de {summary['articles_total']:,} artículos]({SITE}/mapa)",
        f"`leyes-pe-articulos.jsonl` ({summary['articles_total']:,} artículos del SPIJ listos para RAG y embeddings)",
        f"`leyes-pe-congreso-2026.jsonl` ({census:,} expedientes)",
        f"audita los {axioms['theorems_audited']} teoremas (0 `sorry`, 0 `native_decide`)",
        f"[![verify]({REPO}/actions/workflows/verify.yml/badge.svg)]({REPO}/actions/workflows/verify.yml)",
        f"{REPO}/releases/tag/{RELEASE}",
    ]
    expected_snippets += [f"({SITE}{route})" for route in ("/mapa", "/congreso", "/congreso/mapa", "/lint", "/congreso/feed.xml")]
    if web_stats:
        expected_snippets.append(
            f"| Hallazgos publicados en la web | {web_stats['published_total']} ({web_stats['deep_total']} de lectura profunda + "
            f"{web_stats['auto_published']} automáticos; {web_stats['holds_total']} señales retenidas, todas por el documento "
            "parcial del Código Penal `H682692` en el SPIJ) |"
        )

    failures = [snip for snip in expected_snippets if snip not in readme]
    if "\u2013" in readme or "\u2014" in readme:
        failures.append("README.md contains an en or em dash")
    if axioms["native_decide_used"] or axioms["sorry_used"] or axioms["forbidden_axioms_count"] != 0:
        failures.append("Axiom audit failed")
    if axioms["theorems_verified"] != axioms["theorems_audited"] or axioms.get("missing_from_output"):
        failures.append("Not every audited theorem verified")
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
