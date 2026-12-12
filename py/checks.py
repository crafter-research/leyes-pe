#!/usr/bin/env python3
"""Run deterministic statutory checks over parsed SPIJ norms and emit Lean-witnessed findings."""

from __future__ import annotations

import hashlib
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CATALOG_PATH = ROOT / "catalog" / "pilot.json"
PARSED_DIR = ROOT / "data" / "parsed"
REFS_PATH = ROOT / "data" / "refs.json"
FINDINGS_PATH = ROOT / "data" / "findings.json"
SUMMARY_PATH = ROOT / "data" / "summary.json"

# Obsolete / renamed Peruvian public institutions (exact verbatim tokens checked by Lean kernel)
STALE_AGENCIES: list[tuple[str, str]] = [
    ("Consejo Nacional de la Magistratura", "Reemplazado por la Junta Nacional de Justicia (Ley N.° 30904, 2019)"),
    ("CONSUCODE", "Reemplazado por OSCE (2008) y luego por OECE (Ley N.° 32069)"),
    ("CONASEV", "Renombrada Superintendencia del Mercado de Valores - SMV (Ley N.° 29782, 2011)"),
    ("INRENA", "Absorbido por SERNANP / SERFOR / ANA (D.L. N.° 1013 / D.S. 030-2008-AG)"),
    ("MIMDES", "Renombrado Ministerio de la Mujer y Poblaciones Vulnerables - MIMP (D.L. N.° 1098, 2012)"),
    ("PROMUDEH", "Renombrado MIMDES (2002) y luego MIMP (2012)"),
    ("PRONAA", "Extinto por D.S. N.° 007-2012-MIDIS"),
    ("CONAM", "Absorbido por el Ministerio del Ambiente - MINAM (D.L. N.° 1013, 2008)"),
    ("Organismo Supervisor de las Contrataciones del Estado", "Reemplazado por el OECE bajo la Ley N.° 32069 (vigente desde 2025)"),
    ("OSCE", "Reemplazado por el OECE bajo la Ley N.° 32069 (vigente desde 2025)"),
    ("Tribunal de Contrataciones del Estado", "Renombrado Tribunal de Contrataciones Públicas bajo la Ley N.° 32069"),
]

# Word-boundary regex for short acronyms (`OSCE`, `CONAM`, etc.)
def find_agency_in_text(text: str, agency: str) -> int:
    if agency.isupper() and len(agency) <= 10:
        m = re.search(rf"\b{re.escape(agency)}\b", text)
        return m.start() if m else -1
    return text.find(agency)


def _is_mark_lower(c: str) -> bool:
    return ("a" <= c <= "z") or c == "ñ"


def _is_mark_upper(c: str) -> bool:
    return ("A" <= c <= "Z") or c == "Ñ"


def _is_enum_token_char(c: str) -> bool:
    # Lean `Char.isDigit` is ASCII-only, so is this check.
    return ("0" <= c <= "9") or c == "." or _is_mark_lower(c) or _is_mark_upper(c)


def _is_non_roman_upper(c: str) -> bool:
    return _is_mark_upper(c) and c not in "IVX"


def _mark_valid(n: int, ups: int, lo: bool, nr: bool) -> bool:
    """Enumeration marker token: `a`, `ii`, `b.1`, `12`, `I`, `C`, `A.1`, `IV`, `XII` (never `Ley`, `SUNAT`)."""
    return 1 <= n <= 7 and (ups == 0 or (not lo and (ups == 1 or (not nr and ups <= 4))))


DELIM_SEPS = ' \n\t,;:"“'


def delims_unbalanced_py(s: str) -> bool:
    """Exact mirror of `PeLaw.delimsUnbalanced` in Lean 4.

    Counts `(` against `)` while ignoring the closing `)` of Peruvian statutory enumeration markers that
    open a line or follow whitespace/punctuation: `a)`, `l)`, `ii)`, `1)`, `1.1)`, `b.3)`, `I)`, `C)`,
    `IV)` and the spaced form `d )`. Any other unmatched `)` or unclosed `(` is unbalanced.
    """
    depth = 0
    sep = True
    n = ups = 0
    lo = nr = gap = False
    for c in s:
        if c == "(":
            depth += 1
            sep, n, ups, lo, nr, gap = True, 0, 0, False, False, False
        elif c == ")":
            if depth == 0:
                if sep and _mark_valid(n, ups, lo, nr):
                    sep, n, ups, lo, nr, gap = False, 0, 0, False, False, False
                else:
                    return True
            else:
                depth -= 1
                sep, n, ups, lo, nr, gap = False, 0, 0, False, False, False
        elif c == " " and sep and not gap and _mark_valid(n, ups, lo, nr):
            gap = True
        elif c in DELIM_SEPS:
            sep, n, ups, lo, nr, gap = True, 0, 0, False, False, False
        elif sep and _is_enum_token_char(c):
            up = 1 if _is_mark_upper(c) else 0
            if gap:
                n, ups, lo, nr, gap = 1, up, _is_mark_lower(c), _is_non_roman_upper(c), False
            else:
                n, ups = n + 1, ups + up
                lo = lo or _is_mark_lower(c)
                nr = nr or _is_non_roman_upper(c)
        else:
            sep, n, ups, lo, nr, gap = False, 0, 0, False, False, False
    return depth != 0


def make_finding_id(parts: list[str]) -> str:
    h = hashlib.sha256("|".join(parts).encode("utf-8")).hexdigest()[:10]
    return f"F_{h}"


def extract_containing_paragraph(art_text: str, pos: int, quote_len: int) -> tuple[str, int]:
    """Return the exact verbatim paragraph (line) containing [pos : pos+quote_len] and relative offset."""
    p_start = art_text.rfind("\n", 0, pos) + 1
    p_end = art_text.find("\n", pos + quote_len)
    if p_end == -1:
        p_end = len(art_text)
    para = art_text[p_start:p_end]
    rel_pos = pos - p_start
    # If a single SPIJ paragraph exceeds 600 chars, anchor to the exact sentence window containing the quote
    if len(para) > 600:
        s_start = max(0, rel_pos - 160)
        s_end = min(len(para), rel_pos + quote_len + 160)
        while s_start > 0 and para[s_start - 1] not in " \t":
            s_start -= 1
        while s_end < len(para) and para[s_end] not in " \t":
            s_end += 1
        para = para[s_start:s_end]
        rel_pos = rel_pos - s_start
    return para, rel_pos
def make_excerpt(text: str, start: int, length: int, pad: int = 45) -> tuple[str, int]:
    line_start = text.rfind("\n", 0, start) + 1
    line_end = text.find("\n", start + length)
    if line_end == -1:
        line_end = len(text)
    q_start = max(line_start, start - pad)
    q_end = min(line_end, start + length + pad)
    return text[q_start:q_end], q_start


def run_checks() -> dict:
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    refs_data = json.loads(REFS_PATH.read_text(encoding="utf-8"))

    laws: dict[str, dict] = {}
    for norm in catalog["norms"]:
        laws[norm["id"]] = json.loads((PARSED_DIR / f"{norm['id']}.json").read_text(encoding="utf-8"))

    findings: list[dict] = []

    # 1. Reference findings (`missingArt`, `repealedArt`, `repealedLaw`) from extract_refs
    for rf in refs_data["failed_refs"]:
        src_law = laws[rf["src_law"]]
        if "src_art_idx" in rf and 0 <= rf["src_art_idx"] < len(src_law["articles"]):
            src_art = src_law["articles"][rf["src_art_idx"]]
        else:
            src_art = next(a for a in src_law["articles"] if a["num"] == rf["src_art"])
        art_text = src_art["text"]
        quote = rf["quote"]
        pos = rf["pos"]
        assert art_text[pos : pos + len(quote)] == quote, f"Offset mismatch for {rf}"
        para_text, para_pos = extract_containing_paragraph(art_text, pos, len(quote))
        assert para_text[para_pos : para_pos + len(quote)] == quote

        fid = make_finding_id([rf["kind"], rf["src_law"], rf["src_art"], rf["dst_law"], rf["dst_art"], str(pos)])
        findings.append(
            {
                "id": fid,
                "family": "reference",
                "kind": rf["kind"],
                "how": "proved",
                "src_law": rf["src_law"],
                "src_art": rf["src_art"],
                "dst_law": rf["dst_law"],
                "dst_art": rf["dst_art"],
                "dst_art_idx": rf.get("dst_art_idx"),
                "quote": quote,
                "quote_pos": para_pos,
                "art_text": para_text,
                "reason": rf["reason"],
            }
        )

    # 2. Structural numbering checks (`duplicateArt`, `skippedArt`), delimiter checks, and stale agencies
    for lid, law in laws.items():
        if law["status"] != "inForce":
            continue

        arts = law["articles"]
        counts = Counter(a["num"] for a in arts)
        for num, cnt in sorted(counts.items()):
            if cnt >= 2:
                fid = make_finding_id(["duplicateArt", lid, num])
                findings.append(
                    {
                        "id": fid,
                        "family": "numbering",
                        "kind": "duplicateArt",
                        "how": "proved",
                        "src_law": lid,
                        "src_art": num,
                        "dst_law": lid,
                        "dst_art": num,
                        "quote": f"Artículo {num} appears {cnt} times",
                        "quote_pos": 0,
                        "art_text": "",
                        "reason": f"Duplicate article designation '{num}' ({cnt} occurrences) in {lid}",
                    }
                )

        # Check integer numbering sequence gaps (`n` and `n+2` exist, `n+1` absent anywhere in law)
        int_positions: dict[int, int] = {}
        for idx, a in enumerate(arts):
            if a["num"].isdigit():
                n = int(a["num"])
                if n not in int_positions:
                    int_positions[n] = idx
        if int_positions:
            max_n = max(int_positions)
            for n in range(1, max_n - 1):
                if n in int_positions and (n + 1) not in int_positions and (n + 2) in int_positions:
                    fid = make_finding_id(["skippedArt", lid, str(n + 1)])
                    findings.append(
                        {
                            "id": fid,
                            "family": "numbering",
                            "kind": "skippedArt",
                            "how": "proved",
                            "src_law": lid,
                            "src_art": str(n),
                            "dst_law": lid,
                            "dst_art": str(n + 1),
                            "prev_idx": int_positions[n],
                            "next_idx": int_positions[n + 2],
                            "prev_num": str(n),
                            "next_num": str(n + 2),
                            "missing_num": str(n + 1),
                            "quote": f"Artículo {n} -> Artículo {n+2} (missing Artículo {n+1})",
                            "quote_pos": 0,
                            "art_text": "",
                            "reason": f"Skipped article number {n+1} between Art. {n} and Art. {n+2} in {lid}",
                        }
                    )

        # Per-article textual & stale-agency checks
        for art in arts:
            if art["status"] != "inForce":
                continue
            text = art["text"]

            # Unbalanced delimiters (checked per-paragraph <= 450 chars for fast kernel reduction)
            for para in text.splitlines():
                para = para.strip()
                if para and len(para) <= 450 and delims_unbalanced_py(para):
                    fid = make_finding_id(["unbalancedDelims", lid, art["num"], para[:60]])
                    findings.append(
                        {
                            "id": fid,
                            "family": "wording",
                            "kind": "unbalancedDelims",
                            "how": "proved",
                            "src_law": lid,
                            "src_art": art["num"],
                            "dst_law": lid,
                            "dst_art": art["num"],
                            "quote": para[:160],
                            "quote_pos": 0,
                            "art_text": para,
                            "reason": f"Unbalanced parentheses in Art. {art['num']} of {lid}",
                        }
                    )
                    break

            # Obsolete / renamed Peruvian public institutions
            for agency, note in STALE_AGENCIES:
                # Skip mentioning OSCE/Tribunal inside laws whose own text explains the transition (Ley 32069 / DS 009-2025-EF)
                if agency in ("OSCE", "Organismo Supervisor de las Contrataciones del Estado", "Tribunal de Contrataciones del Estado") and lid in ("LEY-32069", "DS-009-2025-EF"):
                    continue
                pos = find_agency_in_text(text, agency)
                if pos != -1:
                    quote, q_pos = make_excerpt(text, pos, len(agency))
                    agency_pos_in_quote = pos - q_pos
                    para_text, para_pos = extract_containing_paragraph(text, q_pos, len(quote))
                    assert quote[agency_pos_in_quote : agency_pos_in_quote + len(agency)] == agency
                    assert para_text[para_pos : para_pos + len(quote)] == quote
                    fid = make_finding_id(["staleAgency", lid, art["num"], agency, str(pos)])
                    findings.append(
                        {
                            "id": fid,
                            "family": "outdated",
                            "kind": "staleAgency",
                            "how": "proved",
                            "src_law": lid,
                            "src_art": art["num"],
                            "dst_law": lid,
                            "dst_art": art["num"],
                            "agency": agency,
                            "agency_pos": agency_pos_in_quote,
                            "quote": quote,
                            "quote_pos": para_pos,
                            "art_text": para_text,
                            "reason": f"Obsolete institution '{agency}' cited in live Art. {art['num']} of {lid}. {note}",
                        }
                    )

    # Sort deterministically
    findings.sort(key=lambda f: (f["family"], f["kind"], f["src_law"], f["src_art"], f["id"]))

    by_family = Counter(f["family"] for f in findings)
    by_kind = Counter(f["kind"] for f in findings)
    by_law = Counter(f["src_law"] for f in findings)

    total_arts = sum(len(l["articles"]) for l in laws.values())
    live_arts = sum(1 for l in laws.values() for a in l["articles"] if a["status"] == "inForce")
    rep_arts = sum(1 for l in laws.values() for a in l["articles"] if a["status"] == "repealed")

    summary = {
        "pilot_id": catalog["pilot_id"],
        "laws_total": len(laws),
        "laws_in_force": sum(1 for l in laws.values() if l["status"] == "inForce"),
        "laws_repealed": sum(1 for l in laws.values() if l["status"] == "repealed"),
        "articles_total": total_arts,
        "articles_in_force": live_arts,
        "articles_repealed": rep_arts,
        "refs_proved_live": refs_data["resolved_live_count"],
        "findings_total": len(findings),
        "findings_by_family": dict(sorted(by_family.items())),
        "findings_by_kind": dict(sorted(by_kind.items())),
        "findings_by_law": dict(sorted(by_law.items())),
    }

    FINDINGS_PATH.write_text(json.dumps(findings, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    SUMMARY_PATH.write_text(json.dumps(summary, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(json.dumps(summary, indent=2, ensure_ascii=False))
    print("\n=== SAMPLE FINDINGS (up to 3 per kind) ===")
    shown: Counter[str] = Counter()
    for f in findings:
        if shown[f["kind"]] < 3:
            shown[f["kind"]] += 1
            print(f"[{f['kind']}] {f['src_law']} Art.{f['src_art']} -> {f['dst_law']} {f['dst_art']}: {f['reason']}")
            print(f"   quote: {f['quote'][:130]}")
    return summary


if __name__ == "__main__":
    run_checks()
