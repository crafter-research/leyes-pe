#!/usr/bin/env python3
"""Single-law / Congreso bill linter (`pe-law-lint`).

Checks a single Peruvian bill or norm (from a local text/markdown file, stdin, or live SPIJ H-id)
against the `leyes-pe` catalog for:
- broken internal or cross-law article references,
- references to repealed articles or repealed laws (`D.S. 004-2019-JUS`, `Ley 30225`, `D.S. 082-2019-EF`),
- duplicate or skipped article numbers,
- unbalanced parentheses (respecting Peruvian `a)` / `1.1)` list markers),
- obsolete/renamed Peruvian public institutions (`OSCE`, `CONSUCODE`, `CNM`, `CONASEV`, etc.).
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import urllib.request
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "py"))

from checks import STALE_AGENCIES, delims_unbalanced_py, find_agency_in_text
from extract_refs import ART_SINGLE_RE, LAW_MENTION_PATTERNS, resolve_target_law
from parse_spij import ART_HDR_RE, NON_ART_START_RE, normalize_art_num, parse_norm_html

CATALOG_PATH = ROOT / "catalog" / "pilot.json"
PARSED_DIR = ROOT / "data" / "parsed"
BACK_URL = "https://spijwsii.minjus.gob.pe/spij-ext-back"


def parse_plain_text(text: str, doc_id: str) -> dict:
    lines = [re.sub(r"[ \t]+", " ", ln).strip() for ln in text.splitlines()]
    lines = [ln for ln in lines if ln]
    articles: list[dict] = []
    cur: dict | None = None
    for ln in lines:
        m = ART_HDR_RE.match(ln)
        if m and not NON_ART_START_RE.match(ln):
            num = normalize_art_num(m)
            if num is not None:
                if cur is not None:
                    cur["text"] = "\n".join(cur.pop("lines"))
                    articles.append(cur)
                cur = {"num": num, "status": "inForce", "lines": [ln]}
                continue
        if cur is not None:
            cur["lines"].append(ln)
    if cur is not None:
        cur["text"] = "\n".join(cur.pop("lines"))
        articles.append(cur)
    if not articles:
        articles = [{"num": "1", "status": "inForce", "text": text.strip()}]
    return {
        "id": doc_id,
        "spij_id": doc_id,
        "status": "inForce",
        "parent_law": None,
        "articles": articles,
    }


def fetch_spij_norm(spij_id: str) -> dict:
    auth_req = urllib.request.Request(
        f"{BACK_URL}/authenticate",
        data=json.dumps({"usuario": "spijext", "clave": "password", "tipo": 0}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(auth_req, timeout=30) as r:
        tok = json.loads(r.read().decode("utf-8"))["value"]
    req = urllib.request.Request(f"{BACK_URL}/api/detallenorma/{spij_id}", headers={"Authorization": f"Bearer {tok}"})
    with urllib.request.urlopen(req, timeout=45) as r:
        raw = json.loads(r.read().decode("utf-8", errors="replace"), strict=False)
    meta = {
        "id": spij_id,
        "spij_id": spij_id,
        "kind": raw.get("dispositivoLegal") or "NORMA",
        "number": raw.get("codigoNorma") or spij_id,
        "short_name": f"{raw.get('dispositivoLegal') or ''} {raw.get('codigoNorma') or spij_id}".strip(),
        "status": "inForce",
        "aliases": [],
    }
    return parse_norm_html(meta, raw)


def lint_law(law: dict) -> dict:
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    ref_laws: dict[str, dict] = {law["id"]: law}
    art_index: dict[str, dict[str, dict]] = {
        law["id"]: {a["num"]: a for a in law["articles"]}
    }
    for norm in catalog["norms"]:
        p = PARSED_DIR / f"{norm['id']}.json"
        if p.exists():
            d = json.loads(p.read_text(encoding="utf-8"))
            ref_laws[norm["id"]] = d
            art_index[norm["id"]] = {a["num"]: a for a in d["articles"]}

    issues: list[dict] = []
    arts = law["articles"]

    # 1. Duplicate article numbers
    counts = Counter(a["num"] for a in arts)
    for num, cnt in sorted(counts.items()):
        if cnt >= 2:
            issues.append(
                {
                    "family": "numbering",
                    "kind": "duplicateArt",
                    "art": num,
                    "message": f"Artículo {num} aparece {cnt} veces",
                }
            )

    # 2. Skipped integer article numbers
    ints = {int(a["num"]) for a in arts if a["num"].isdigit()}
    if ints:
        for n in range(1, max(ints) - 1):
            if n in ints and (n + 1) not in ints and (n + 2) in ints:
                issues.append(
                    {
                        "family": "numbering",
                        "kind": "skippedArt",
                        "art": str(n),
                        "message": f"Salto de numeración: existe Artículo {n} y {n+2}, falta {n+1}",
                    }
                )

    # 3. Per-article checks
    for art in arts:
        if art["status"] != "inForce":
            continue
        text = art["text"]
        m_lead = re.match(r"^Art[ií]culo\s+[\w\-]+[\.\-:\s]*", text, re.I)
        offset = m_lead.end() if m_lead else 0

        if delims_unbalanced_py(text):
            issues.append(
                {
                    "family": "wording",
                    "kind": "unbalancedDelims",
                    "art": art["num"],
                    "message": f"Paréntesis desbalanceados en Artículo {art['num']}",
                }
            )

        for agency, note in STALE_AGENCIES:
            pos = find_agency_in_text(text, agency)
            if pos != -1:
                issues.append(
                    {
                        "family": "outdated",
                        "kind": "staleAgency",
                        "art": art["num"],
                        "message": f"Entidad obsoleta '{agency}' en Artículo {art['num']}. {note}",
                    }
                )

        for m in ART_SINGLE_RE.finditer(text, offset):
            raw_num = m.group(1).upper()
            tail = m.group("tail") or ""
            dst_id, _ = resolve_target_law(law, tail)
            if dst_id is None or dst_id not in ref_laws:
                continue
            dst_law = ref_laws[dst_id]
            if dst_law["status"] == "repealed":
                issues.append(
                    {
                        "family": "reference",
                        "kind": "repealedLaw",
                        "art": art["num"],
                        "message": f"Cita a norma derogada {dst_id} (derogada por {dst_law.get('repealed_by')})",
                        "quote": m.group(0)[:100],
                    }
                )
            elif raw_num not in art_index[dst_id]:
                issues.append(
                    {
                        "family": "reference",
                        "kind": "missingArt",
                        "art": art["num"],
                        "message": f"Cita a Artículo {raw_num} inexistente en {dst_id}",
                        "quote": m.group(0)[:100],
                    }
                )
            elif art_index[dst_id][raw_num]["status"] == "repealed":
                issues.append(
                    {
                        "family": "reference",
                        "kind": "repealedArt",
                        "art": art["num"],
                        "message": f"Cita a Artículo {raw_num} derogado en {dst_id}",
                        "quote": m.group(0)[:100],
                    }
                )

        for rep_id in ("DS-004-2019-JUS", "LEY-30225", "DS-082-2019-EF"):
            pat = dict(LAW_MENTION_PATTERNS)[rep_id]
            for m in pat.finditer(text, offset):
                issues.append(
                    {
                        "family": "reference",
                        "kind": "repealedLaw",
                        "art": art["num"],
                        "message": f"Mención a norma derogada {rep_id} ({ref_laws[rep_id]['short_name']})",
                        "quote": text[max(0, m.start() - 25) : min(len(text), m.end() + 25)],
                    }
                )

    return {
        "doc_id": law["id"],
        "articles_scanned": len(arts),
        "issues_count": len(issues),
        "issues": issues,
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="Lint a Peruvian bill or norm against the leyes-pe catalog.")
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--file", type=Path, help="Local .txt or .md file containing statutory text")
    g.add_argument("--spij-id", type=str, help="Live MINJUSDH SPIJ H-id (e.g. H1379381)")
    g.add_argument("--stdin", action="store_true", help="Read statutory text from stdin")
    ap.add_argument("--json", action="store_true", dest="as_json", help="Emit JSON output")
    args = ap.parse_args()

    if args.file:
        law = parse_plain_text(args.file.read_text(encoding="utf-8"), args.file.stem)
    elif args.spij_id:
        law = fetch_spij_norm(args.spij_id)
    else:
        law = parse_plain_text(sys.stdin.read(), "stdin-bill")

    result = lint_law(law)
    if args.as_json:
        print(json.dumps(result, indent=2, ensure_ascii=False))
    else:
        print(f"leyes-pe lint | {result['doc_id']} | articles={result['articles_scanned']} | issues={result['issues_count']}")
        for it in result["issues"]:
            print(f"  [{it['family']}/{it['kind']}] Art.{it['art']}: {it['message']}")
            if it.get("quote"):
                print(f"      quote: {it['quote']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
