#!/usr/bin/env python3
"""Audit Lean axioms of EVERY theorem in PeLaw to prove zero `native_decide` / `sorryAx`.

The theorem list is `data/theorem_locs.json` (written by `py/gen_lean.py`), which locates every
`theorem` declared in `lean/PeLaw/Kernel.lean`, `lean/PeLaw/Logic.lean` and the generated
`PeLaw.Refs.*` / `PeLaw.Faults.*` shards, so new hand-written theorems are audited automatically.
"""

from __future__ import annotations

import json
import os
import re
import subprocess
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LEAN_DIR = ROOT / "lean"
INDEX_PATH = ROOT / "data" / "lean_index.json"
LOCS_PATH = ROOT / "data" / "theorem_locs.json"
OUT_PATH = ROOT / "data" / "axioms.json"

ALLOWED_AXIOMS = {"propext", "Classical.choice", "Quot.sound"}


def module_group(loc: dict) -> str:
    return {
        "lean/PeLaw/Kernel.lean": "PeLaw.Kernel",
        "lean/PeLaw/Logic.lean": "PeLaw.Logic",
    }.get(loc["file"], "PeLaw." + loc["file"].split("/")[2])


def main() -> int:
    idx = json.loads(INDEX_PATH.read_text(encoding="utf-8"))
    locs: dict[str, dict] = json.loads(LOCS_PATH.read_text(encoding="utf-8"))
    all_thms = list(locs)

    generated = idx["ref_theorems"] + idx["fault_theorems"]
    not_located = [t for t in generated if t not in locs]
    if not_located:
        print(f"lean_index.json theorems missing from theorem_locs.json: {not_located[:5]}")
        return 1

    script_lines = ["import PeLaw"] + [f"#print axioms {t}" for t in all_thms]
    env = os.environ.copy()
    env["PATH"] = f"{Path.home() / '.elan' / 'bin'}:/opt/homebrew/bin:{env.get('PATH', '')}"

    proc = subprocess.run(
        ["lake", "env", "lean", "--stdin"],
        cwd=LEAN_DIR,
        input="\n".join(script_lines) + "\n",
        text=True,
        capture_output=True,
        env=env,
        check=False,
    )
    if proc.returncode != 0:
        print("STDERR:", proc.stderr)
        print("STDOUT:", proc.stdout)
        return proc.returncode

    axioms_map: dict[str, list[str]] = {}
    forbidden_hits: list[dict] = []
    for line in proc.stdout.splitlines():
        m_none = re.match(r"^'([^']+)' does not depend on any axioms$", line.strip())
        if m_none:
            axioms_map[m_none.group(1)] = []
            continue
        m_ax = re.match(r"^'([^']+)' depends on axioms: \[([^\]]*)\]$", line.strip())
        if m_ax:
            name = m_ax.group(1)
            axs = [a.strip() for a in m_ax.group(2).split(",") if a.strip()]
            axioms_map[name] = axs
            bad = [a for a in axs if a not in ALLOWED_AXIOMS]
            if bad:
                forbidden_hits.append({"theorem": name, "forbidden": bad})

    missing = [t for t in all_thms if t not in axioms_map]
    report = {
        "theorems_audited": len(all_thms),
        "theorems_verified": len(axioms_map),
        "theorems_by_module": dict(sorted(Counter(module_group(locs[t]) for t in all_thms).items())),
        "logic_theorems": [t for t in all_thms if module_group(locs[t]) == "PeLaw.Logic"],
        "missing_from_output": missing,
        "forbidden_axioms_count": len(forbidden_hits),
        "forbidden_hits": forbidden_hits,
        "distinct_axioms_used": sorted({a for axs in axioms_map.values() for a in axs}),
        "native_decide_used": any(
            "Lean.ofReduceBool" in axs or "Lean.trustCompiler" in axs for axs in axioms_map.values()
        ),
        "sorry_used": any("sorryAx" in axs for axs in axioms_map.values()),
    }
    OUT_PATH.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))
    if missing or forbidden_hits:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
