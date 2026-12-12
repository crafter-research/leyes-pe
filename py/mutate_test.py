#!/usr/bin/env python3
"""Mutation oracle test: inject synthetic defects into clean Peruvian law fixtures,
verify Lean 4 kernel accepts every true defect witness AND rejects corrupted witnesses."""

from __future__ import annotations

import json
import os
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LEAN_DIR = ROOT / "lean"
OUT_PATH = ROOT / "data" / "mutation.json"

# 1. Positive tests: every Evidence constructor must verify via `decide +kernel` on synthetic Peruvian fixtures
POSITIVE_LEAN = r'''
import PeLaw.Kernel
open PeLaw

def cleanLaw : Law := {
  id := "LEY-TEST-1"
  spijId := "H999991"
  status := Status.inForce
  arts := [
    ⟨"1", Status.inForce, []⟩,
    ⟨"2", Status.repealed, []⟩,
    ⟨"3", Status.inForce, []⟩,
    ⟨"5", Status.inForce, []⟩,
    ⟨"5", Status.inForce, []⟩
  ]
}

def deadLaw : Law := {
  id := "DS-OLD-1"
  spijId := "H999992"
  status := Status.repealed
  arts := [⟨"1", Status.repealed, []⟩]
}

-- M1: valid reference resolves to live article
theorem m1_live_ref :
    (Ref.mk "LEY-TEST-1" "3" cleanLaw 0 "1" none "").checkLive = true := by decide +kernel

-- M2: missing article reference
theorem m2_missing_art :
    (Evidence.missingArt cleanLaw "99" "Conforme al " "artículo 99" " de esta Ley." "Conforme al artículo 99 de esta Ley.").check = true := by
  decide +kernel

-- M3: reference to repealed article
theorem m3_repealed_art :
    (Evidence.repealedArt cleanLaw 1 "2" "Aplica el " "artículo 2" " vigente." "Aplica el artículo 2 vigente.").check = true := by
  decide +kernel

-- M4: reference to repealed law
theorem m4_repealed_law :
    (Evidence.repealedLaw deadLaw "Según el " "DS-OLD-1" " aprobado." "Según el DS-OLD-1 aprobado.").check = true := by
  decide +kernel

-- M5: duplicate article designation
theorem m5_duplicate_art :
    (Evidence.duplicateArt cleanLaw "5").check = true := by decide +kernel

-- M6: skipped article number (3 -> 5, missing 4)
theorem m6_skipped_art :
    (Evidence.skippedArt cleanLaw 2 3 "3" "5" "4").check = true := by decide +kernel

-- M7: unbalanced parenthesis detected, also next to list markers (`I)`, `d )`) that are ignored
theorem m7_unbalanced_paren :
    (Evidence.unbalancedDelims "Artículo 1.- (sin cierre de paréntesis").check = true ∧
    (Evidence.unbalancedDelims "I) Diligencias (sin cierre de paréntesis").check = true ∧
    (Evidence.unbalancedDelims "d ) Plazo de diez días hábiles) vencido").check = true ∧
    (Evidence.unbalancedDelims "a) Remite a la SUNAT) y al MEF").check = true := by decide +kernel

-- M7b: Peruvian statutory list markers `a)`, `b.1)`, `I)`, `C)`, `l)`, `ii)`, `IV)`, `1)`, `d )` are not delimiters
theorem m7b_valid_enum_markers :
    delimsUnbalanced "Artículo 1.- Requisitos:\na) Primero (claro).\nb.1) Segundo.\nI) Tercero; C) Cuarto.\nl) Quinto; ii) Sexto; IV) Séptimo; 1) Octavo.\nd ) Noveno." = false := by decide +kernel

-- M8: stale Peruvian agency
theorem m8_stale_agency :
    (Evidence.staleAgency "el rol de " "CONSUCODE" " en licitaciones" "el rol de CONSUCODE en licitaciones" "Se regula " "." "Se regula el rol de CONSUCODE en licitaciones.").check = true := by
  decide +kernel
'''

# 2. Negative tests: Lean kernel MUST REJECT invalid / falsified claims (proving non-vacuity!)
NEGATIVE_CASES = [
    (
        "neg_ref_to_repealed_claimed_live",
        '''import PeLaw.Kernel
open PeLaw
def l : Law := ⟨"L", "H1", Status.inForce, [⟨"1", Status.repealed, []⟩]⟩
theorem bad : (Ref.mk "L" "2" l 0 "1" none "").checkLive = true := by decide +kernel
''',
    ),
    (
        "neg_missing_art_actually_exists",
        '''import PeLaw.Kernel
open PeLaw
def l : Law := ⟨"L", "H1", Status.inForce, [⟨"1", Status.inForce, []⟩]⟩
theorem bad : (Evidence.missingArt l "1" "ver " "artículo 1" "" "ver artículo 1").check = true := by decide +kernel
''',
    ),
    (
        "neg_forged_quote_split",
        '''import PeLaw.Kernel
open PeLaw
def l : Law := ⟨"L", "H1", Status.inForce, [⟨"1", Status.inForce, []⟩]⟩
theorem bad : (Evidence.missingArt l "99" "" "artículo 99" "" "texto real sin cita").check = true := by decide +kernel
''',
    ),
    (
        "neg_balanced_parens_claimed_unbalanced",
        '''import PeLaw.Kernel
open PeLaw
theorem bad : (Evidence.unbalancedDelims "Artículo 1.- a) Válido (ok). I) Otro; d ) Más.").check = true := by decide +kernel
''',
    ),
]


def run_lean(code: str) -> tuple[int, str]:
    env = os.environ.copy()
    env["PATH"] = f"{Path.home() / '.elan' / 'bin'}:/opt/homebrew/bin:{env.get('PATH', '')}"
    proc = subprocess.run(
        ["lake", "env", "lean", "--stdin"],
        cwd=LEAN_DIR,
        input=code,
        text=True,
        capture_output=True,
        env=env,
        check=False,
    )
    return proc.returncode, (proc.stdout + proc.stderr).strip()


def main() -> int:
    pos_rc, pos_out = run_lean(POSITIVE_LEAN)
    pos_pass = pos_rc == 0

    neg_results = []
    for name, code in NEGATIVE_CASES:
        rc, out = run_lean(code)
        rejected = rc != 0
        neg_results.append({"case": name, "rejected_by_kernel": rejected, "exit_code": rc})

    all_neg_rejected = all(r["rejected_by_kernel"] for r in neg_results)
    report = {
        "positive_suite_cases": 9,
        "positive_suite_passed": pos_pass,
        "positive_error": "" if pos_pass else pos_out[:400],
        "negative_suite_cases": len(neg_results),
        "negative_suite_all_rejected": all_neg_rejected,
        "negative_cases": neg_results,
        "passed": pos_pass and all_neg_rejected,
    }
    OUT_PATH.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))
    return 0 if report["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
