#!/usr/bin/env python3
"""Generate sharded parallel Lean 4.36.0 modules (`PeLaw.Data.*`, `PeLaw.Refs.*`, `PeLaw.Faults.*`)
verified strictly with `decide +kernel` (zero `native_decide`).

Also writes `data/theorem_locs.json`: the exact 1-based `file:line` of every theorem in the Lean
package (hand-written `PeLaw/Kernel.lean` and `PeLaw/Logic.lean` plus the generated shards), read back
from the files on disk, for GitHub deep links such as `lean/PeLaw/Faults/F00.lean#L42`."""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CATALOG_PATH = ROOT / "catalog" / "pilot.json"
PARSED_DIR = ROOT / "data" / "parsed"
REFS_PATH = ROOT / "data" / "refs.json"
FINDINGS_PATH = ROOT / "data" / "findings.json"
LEAN_DIR = ROOT / "lean"
PELAW_DIR = LEAN_DIR / "PeLaw"
THEOREM_LOCS_PATH = ROOT / "data" / "theorem_locs.json"
HAND_WRITTEN_MODULES = ("Kernel.lean", "Logic.lean")

DATA_SHARDS = 8
REFS_SHARDS = 8
REFS_BATCH_SIZE = 50
FAULTS_SHARDS = 6


def lean_ident(s: str) -> str:
    return re.sub(r"[^A-Za-z0-9_]", "_", s)


def lean_str(s: str) -> str:
    out = []
    for ch in s:
        if ch == "\\":
            out.append("\\\\")
        elif ch == '"':
            out.append('\\"')
        elif ch == "\n":
            out.append("\\n")
        elif ch == "\r":
            out.append("\\r")
        elif ch == "\t":
            out.append("\\t")
        elif ord(ch) < 32:
            out.append(f"\\x{ord(ch):02x}")
        else:
            out.append(ch)
    return '"' + "".join(out) + '"'


def lean_status(st: str) -> str:
    return {
        "inForce": "Status.inForce",
        "repealed": "Status.repealed",
        "omitted": "Status.omitted",
        "notYetInForce": "Status.notYetInForce",
    }[st]


def split_str(hay: str, needle: str, pos: int) -> tuple[str, str]:
    assert hay[pos : pos + len(needle)] == needle
    return hay[:pos], hay[pos + len(needle) :]


def clean_dir(d: Path) -> None:
    d.mkdir(parents=True, exist_ok=True)
    for old in d.glob("*.lean"):
        old.unlink()


def generate_data(catalog: dict) -> dict[str, tuple[str, str]]:
    """Emit sharded PeLaw/Data/D00..D07.lean and umbrella PeLaw/Data.lean."""
    data_dir = PELAW_DIR / "Data"
    clean_dir(data_dir)

    norms = catalog["norms"]
    buckets: list[list[dict]] = [[] for _ in range(DATA_SHARDS)]
    for i, n in enumerate(norms):
        buckets[i % DATA_SHARDS].append(n)

    law_vars: dict[str, tuple[str, str]] = {}
    shard_mods: list[str] = []

    for s_idx, bucket in enumerate(buckets):
        if not bucket:
            continue
        mod = f"PeLaw.Data.D{s_idx:02d}"
        shard_mods.append(mod)
        lines = [
            "import PeLaw.Kernel",
            "",
            f"namespace {mod}",
            "open PeLaw",
            "",
        ]
        for norm in bucket:
            lid = norm["id"]
            var = f"law_{lean_ident(lid)}"
            law_vars[lid] = (mod, var)
            law = json.loads((PARSED_DIR / f"{lid}.json").read_text(encoding="utf-8"))
            lines.append(f"def {var} : Law := {{")
            lines.append(f"  id := {lean_str(lid)}")
            lines.append(f"  spijId := {lean_str(law['spij_id'])}")
            lines.append(f"  status := {lean_status(law['status'])}")
            lines.append("  arts := [")
            for art in law["articles"]:
                lines.append(f"    ⟨{lean_str(art['num'])}, {lean_status(art['status'])}, []⟩,")
            lines.append("  ]")
            lines.append("}")
            lines.append("")
        lines.append(f"end {mod}")
        lines.append("")
        (data_dir / f"D{s_idx:02d}.lean").write_text("\n".join(lines), encoding="utf-8")

    umbrella = [f"import {m}" for m in shard_mods] + [
        "",
        "namespace PeLaw.Data",
    ] + [f"export {m} ({var})" for _, (m, var) in sorted(law_vars.items())] + [
        "end PeLaw.Data",
        "",
    ]
    (PELAW_DIR / "Data.lean").write_text("\n".join(umbrella), encoding="utf-8")
    return law_vars


def generate_refs(refs_data: dict, law_vars: dict[str, tuple[str, str]]) -> list[str]:
    """Emit sharded PeLaw/Refs/R00..R07.lean compiled in parallel by Lake."""
    refs_dir = PELAW_DIR / "Refs"
    clean_dir(refs_dir)

    resolved = refs_data["resolved_live"]
    batches = [resolved[i : i + REFS_BATCH_SIZE] for i in range(0, len(resolved), REFS_BATCH_SIZE)]
    shard_buckets: list[list[tuple[int, list[dict]]]] = [[] for _ in range(REFS_SHARDS)]
    for b_idx, batch in enumerate(batches):
        shard_buckets[b_idx % REFS_SHARDS].append((b_idx, batch))

    shard_mods: list[str] = []
    theorem_names: list[str] = []

    for s_idx, bucket in enumerate(shard_buckets):
        if not bucket:
            continue
        mod = f"PeLaw.Refs.R{s_idx:02d}"
        shard_mods.append(mod)
        needed_data_mods = sorted({law_vars[r["dst_law"]][0] for _, batch in bucket for r in batch})
        lines = (
            ["import PeLaw.Kernel"]
            + [f"import {dm}" for dm in needed_data_mods]
            + ["", f"namespace {mod}", "open PeLaw"]
            + [f"open {dm}" for dm in needed_data_mods]
            + [""]
        )
        for b_idx, chunk in bucket:
            data_name = f"refs_batch_{b_idx:04d}"
            thm_name = f"refs_batch_{b_idx:04d}_ok"
            sound_name = f"refs_batch_{b_idx:04d}_sound"
            lines.append(f"def {data_name} : List Ref := [")
            for r in chunk:
                _, var = law_vars[r["dst_law"]]
                lines.append(
                    f"  ⟨{lean_str(r['src_law'])}, {lean_str(r['src_art'])}, "
                    f"{var}, {r['dst_art_idx']}, {lean_str(r['dst_art_num'])}, none, \"\"⟩,"
                )
            lines.append("]")
            lines.append(f"theorem {thm_name} : {data_name}.all Ref.checkLive = true := by decide +kernel")
            lines.append(
                f"theorem {sound_name} : ∀ r ∈ {data_name}, LawLive r.dstLaw r.dstArtNum r.dstSubPath :="
            )
            lines.append(f"  refs_all_sound {thm_name}")
            lines.append("")
            theorem_names.append(f"{mod}.{thm_name}")
            theorem_names.append(f"{mod}.{sound_name}")
        lines.append(f"end {mod}")
        lines.append("")
        (refs_dir / f"R{s_idx:02d}.lean").write_text("\n".join(lines), encoding="utf-8")

    (PELAW_DIR / "Refs.lean").write_text("\n".join(f"import {m}" for m in shard_mods) + "\n", encoding="utf-8")
    return theorem_names


def generate_faults(findings: list[dict], law_vars: dict[str, tuple[str, str]]) -> list[str]:
    """Emit sharded PeLaw/Faults/F00..F05.lean compiled in parallel by Lake."""
    faults_dir = PELAW_DIR / "Faults"
    clean_dir(faults_dir)

    shard_buckets: list[list[dict]] = [[] for _ in range(FAULTS_SHARDS)]
    for i, f in enumerate(findings):
        shard_buckets[i % FAULTS_SHARDS].append(f)

    shard_mods: list[str] = []
    theorem_names: list[str] = []
    finding_theorems: dict[str, tuple[str, str]] = {}

    for s_idx, bucket in enumerate(shard_buckets):
        if not bucket:
            continue
        mod = f"PeLaw.Faults.F{s_idx:02d}"
        shard_mods.append(mod)
        needed_data_mods = sorted({law_vars[f["dst_law"]][0] for f in bucket if f.get("dst_law") in law_vars})
        lines = (
            ["import PeLaw.Kernel"]
            + [f"import {dm}" for dm in needed_data_mods]
            + ["", f"namespace {mod}", "open PeLaw"]
            + [f"open {dm}" for dm in needed_data_mods]
            + [""]
        )
        for f in bucket:
            fid = lean_ident(f["id"])
            ev_name = f"ev_{fid}"
            thm_name = f"fault_{fid}_ok"
            holds_name = f"fault_{fid}_holds"
            kind = f["kind"]
            dst_var = law_vars[f["dst_law"]][1] if f.get("dst_law") in law_vars else ""

            if kind == "missingArt":
                pre, post = split_str(f["art_text"], f["quote"], f["quote_pos"])
                ev_expr = (
                    f"Evidence.missingArt {dst_var} {lean_str(f['dst_art'])} "
                    f"{lean_str(pre)} {lean_str(f['quote'])} {lean_str(post)} {lean_str(f['art_text'])}"
                )
            elif kind == "repealedArt":
                pre, post = split_str(f["art_text"], f["quote"], f["quote_pos"])
                ev_expr = (
                    f"Evidence.repealedArt {dst_var} {f['dst_art_idx']} {lean_str(f['dst_art'])} "
                    f"{lean_str(pre)} {lean_str(f['quote'])} {lean_str(post)} {lean_str(f['art_text'])}"
                )
            elif kind == "repealedLaw":
                pre, post = split_str(f["art_text"], f["quote"], f["quote_pos"])
                ev_expr = (
                    f"Evidence.repealedLaw {dst_var} "
                    f"{lean_str(pre)} {lean_str(f['quote'])} {lean_str(post)} {lean_str(f['art_text'])}"
                )
            elif kind == "duplicateArt":
                ev_expr = f"Evidence.duplicateArt {dst_var} {lean_str(f['dst_art'])}"
            elif kind == "skippedArt":
                ev_expr = (
                    f"Evidence.skippedArt {dst_var} {f['prev_idx']} {f['next_idx']} "
                    f"{lean_str(f['prev_num'])} {lean_str(f['next_num'])} {lean_str(f['missing_num'])}"
                )
            elif kind == "unbalancedDelims":
                ev_expr = f"Evidence.unbalancedDelims {lean_str(f['art_text'])}"
            elif kind == "staleAgency":
                a_pre, a_post = split_str(f["quote"], f["agency"], f["agency_pos"])
                q_pre, q_post = split_str(f["art_text"], f["quote"], f["quote_pos"])
                ev_expr = (
                    f"Evidence.staleAgency {lean_str(a_pre)} {lean_str(f['agency'])} {lean_str(a_post)} "
                    f"{lean_str(f['quote'])} {lean_str(q_pre)} {lean_str(q_post)} {lean_str(f['art_text'])}"
                )
            else:
                pre, post = split_str(f["art_text"], f["quote"], f["quote_pos"])
                ev_expr = (
                    f"Evidence.verbatimQuote {lean_str(pre)} {lean_str(f['quote'])} "
                    f"{lean_str(post)} {lean_str(f['art_text'])}"
                )

            lines.append(f"/-- {f['kind']} in {f['src_law']} Art. {f['src_art']}: {f['reason']} -/")
            lines.append(f"def {ev_name} : Evidence := {ev_expr}")
            lines.append(f"theorem {thm_name} : {ev_name}.check = true := by decide +kernel")
            lines.append(f"theorem {holds_name} : {ev_name}.Holds := Evidence.check_sound {thm_name}")
            lines.append("")
            theorem_names.append(f"{mod}.{thm_name}")
            theorem_names.append(f"{mod}.{holds_name}")
            finding_theorems[f["id"]] = (f"{mod}.{thm_name}", f"{mod}.{holds_name}")

        lines.append(f"end {mod}")
        lines.append("")
        (faults_dir / f"F{s_idx:02d}.lean").write_text("\n".join(lines), encoding="utf-8")

    (PELAW_DIR / "Faults.lean").write_text("\n".join(f"import {m}" for m in shard_mods) + "\n", encoding="utf-8")
    (ROOT / "data" / "finding_theorems.json").write_text(
        json.dumps(finding_theorems, indent=2) + "\n", encoding="utf-8"
    )
    return theorem_names


THEOREM_DECL_RE = re.compile(
    r"^\s*(?:@\[[^\]]*\]\s*)?(?:(?:private|protected|noncomputable)\s+)*theorem\s+([^\s:({\[]+)"
)
NAMESPACE_RE = re.compile(r"^\s*namespace\s+([^\s]+)\s*$")
SECTION_RE = re.compile(r"^\s*section(?:\s+([^\s]+))?\s*$")
END_RE = re.compile(r"^\s*end(?:\s+([^\s]+))?\s*$")


def code_lines(src: str) -> list[str]:
    """Each source line with comments and string literals blanked, so only real declarations match."""
    out: list[str] = []
    depth = 0
    in_str = False
    for line in src.split("\n"):
        buf: list[str] = []
        i = 0
        while i < len(line):
            ch, nxt = line[i], line[i + 1 : i + 2]
            if depth > 0:
                if ch == "/" and nxt == "-":
                    depth += 1
                    i += 2
                    continue
                if ch == "-" and nxt == "/":
                    depth -= 1
                    i += 2
                    continue
                buf.append(" ")
            elif in_str:
                if ch == "\\":
                    buf.append("  ")
                    i += 2
                    continue
                if ch == '"':
                    in_str = False
                buf.append(" ")
            elif ch == "/" and nxt == "-":
                depth += 1
                i += 2
                buf.append("  ")
                continue
            elif ch == "-" and nxt == "-":
                break
            elif ch == "'" and not (buf and (buf[-1].isalnum() or buf[-1] in "_'!?.")):
                # Char literal (`'"'`, `'\n'`, `'“'`), never the prime of an identifier such as `d'`.
                end = line.find("'", i + 3) if nxt == "\\" else (i + 2 if line[i + 2 : i + 3] == "'" else -1)
                if end == -1:
                    buf.append(ch)
                    i += 1
                    continue
                buf.append(" " * (end + 1 - i))
                i = end + 1
                continue
            elif ch == '"':
                in_str = True
                buf.append(" ")
            else:
                buf.append(ch)
            i += 1
        out.append("".join(buf))
    return out


def scan_theorems(path: Path) -> list[tuple[str, int]]:
    """Fully qualified name and 1-based line of every `theorem` declared in a Lean file."""
    scopes: list[tuple[str, str]] = []
    found: list[tuple[str, int]] = []
    for lineno, line in enumerate(code_lines(path.read_text(encoding="utf-8")), start=1):
        if m := NAMESPACE_RE.match(line):
            scopes.append(("namespace", m.group(1)))
        elif m := SECTION_RE.match(line):
            scopes.append(("section", m.group(1) or ""))
        elif m := END_RE.match(line):
            if scopes:
                scopes.pop()
        elif m := THEOREM_DECL_RE.match(line):
            ns = ".".join(name for kind, name in scopes if kind == "namespace")
            found.append((f"{ns}.{m.group(1)}" if ns else m.group(1), lineno))
    return found


def write_theorem_locs(expected: list[str]) -> dict[str, dict]:
    """Locate every theorem on disk, verify each line by reading it back, and write data/theorem_locs.json."""
    files = [PELAW_DIR / name for name in HAND_WRITTEN_MODULES]
    files += sorted((PELAW_DIR / "Refs").glob("*.lean")) + sorted((PELAW_DIR / "Faults").glob("*.lean"))
    locs: dict[str, dict] = {}
    for path in files:
        rel = path.relative_to(ROOT).as_posix()
        file_lines = path.read_text(encoding="utf-8").split("\n")
        for full, lineno in scan_theorems(path):
            short = full.rsplit(".", 1)[-1] if "." in full else full
            decl = file_lines[lineno - 1]
            if not re.match(rf"^\s*(?:@\[[^\]]*\]\s*)?(?:(?:private|protected|noncomputable)\s+)*theorem\s+(?:\S+\.)?{re.escape(short)}(?=[\s:({{\[]|$)", decl):
                raise SystemExit(f"{rel}:{lineno} does not declare theorem {full}: {decl!r}")
            if full in locs:
                raise SystemExit(f"theorem {full} declared twice ({locs[full]['file']}:{locs[full]['line']} and {rel}:{lineno})")
            locs[full] = {"file": rel, "line": lineno}
    missing = [t for t in expected if t not in locs]
    if missing:
        raise SystemExit(f"generated theorems not found on disk: {missing[:5]}")
    THEOREM_LOCS_PATH.write_text(json.dumps(locs, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return locs


def main() -> int:
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    refs_data = json.loads(REFS_PATH.read_text(encoding="utf-8"))
    findings = json.loads(FINDINGS_PATH.read_text(encoding="utf-8"))

    law_vars = generate_data(catalog)
    ref_thms = generate_refs(refs_data, law_vars)
    fault_thms = generate_faults(findings, law_vars)

    (LEAN_DIR / "PeLaw.lean").write_text(
        "import PeLaw.Kernel\nimport PeLaw.Data\nimport PeLaw.Refs\nimport PeLaw.Faults\nimport PeLaw.Logic\n",
        encoding="utf-8",
    )

    locs = write_theorem_locs(ref_thms + fault_thms)
    kernel_thms = [t for t, loc in locs.items() if loc["file"] == "lean/PeLaw/Kernel.lean"]
    logic_thms = [t for t, loc in locs.items() if loc["file"] == "lean/PeLaw/Logic.lean"]

    index = {
        "ref_theorems": ref_thms,
        "fault_theorems": fault_thms,
        "total_theorems": len(ref_thms) + len(fault_thms),
        "kernel_theorems": kernel_thms,
        "logic_theorems": logic_thms,
        "all_theorems_total": len(locs),
    }
    (ROOT / "data" / "lean_index.json").write_text(json.dumps(index, indent=2) + "\n", encoding="utf-8")
    print(
        f"Generated sharded Lean modules: {len(law_vars)} laws, "
        f"{len(ref_thms)} ref theorems, {len(fault_thms)} fault theorems; "
        f"data/theorem_locs.json: {len(locs)} theorems ({len(kernel_thms)} kernel, {len(logic_thms)} logic)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
