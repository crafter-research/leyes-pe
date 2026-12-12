#!/usr/bin/env python3
"""Extract Peruvian statutory cross-references across all catalog norms (national + regional)."""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CATALOG_PATH = ROOT / "catalog" / "pilot.json"
PARSED_DIR = ROOT / "data" / "parsed"
REFS_PATH = ROOT / "data" / "refs.json"

ART_NUM_TOKEN = r"(\d+(?:-[A-Z0-9]+)?)"
NUM_OPT = r"(?:N\.?\s*[°º]\.?\s*)?"

ART_SINGLE_RE = re.compile(
    r"\b(?:el\s+|al\s+|del\s+|en\s+el\s+)?art[ií]culo\s+"
    + ART_NUM_TOKEN
    + r"(?:[°º])?"
    + r"(?P<tail>[^;\n]{0,115})",
    re.I,
)

REL_REF_RE = re.compile(
    r"\b(?:el\s+|al\s+|del\s+)?art[ií]culo\s+(?P<dir>anterior|precedente|siguiente)\b",
    re.I,
)

# Coordinated designators that share the law named after them
# (`numeral 4 del artículo 216 o en el artículo 220 de la Ley General de Sociedades`, `artículo 317 y 317-B del Código Penal`).
COORD_ITEM = (
    r"(?:(?:,|\by\b|\bo\b|\be\b|\bu\b)\s*(?:en\s+)?(?:el\s+|los\s+|al\s+|del\s+)?(?:art[ií]culos?\s+)?"
    r"\d+(?:-[A-Z0-9]+)?(?:[°º])?)"
)
SUBDIV_ITEM = r"(?:numeral\s+[\d\.]+(?:\))?|inciso\s+[\w]+(?:\))?|literal\s+[a-z](?:\))?|p[aá]rrafo\s+\w+)"
LEAD_ITEMS = rf"^[\s,]*(?:(?:{COORD_ITEM}|{SUBDIV_ITEM})[\s,]*)*"

EXTERNAL_OTHER_LAW_RE = re.compile(
    LEAD_ITEMS +
    r"(?:de\s+la\s+|del\s+|de\s+este\s+)?(?:"
    r"Ley\s+(?:N\.?\s*[°º]\.?|Org[aá]nica|General|Marco)?\s*\d+|"
    r"Ley\s+Org[aá]nica|"
    r"Decreto\s+(?:Legislativo|Supremo|de\s+Urgencia|Ley)\s+(?:N\.?\s*[°º]\.?)?\s*[\d\-A-Z]+|"
    r"C[óo]digo\s+(?:Penal|Procesal|Tributario|de\s+Comercio|de\s+los\s+Ni[ñn]os|de\s+Ejecuci[óo]n|de\s+Protecci[óo]n|Sanitario|Aduanero|del\s+Medio)|"
    r"Resoluci[óo]n\s+(?:Ministerial|Directoral|Suprema|Legislativa|de\s+Superintendencia)|"
    r"Ordenanza\s+(?:Regional|Municipal)|"
    r"Reglamento\s+(?:del\s+Congreso|de\s+la\s+Ley|de\s+Organizaci[óo]n)|"
    r"Pacto|Convenci[óo]n|Tratado|Estatuto|Texto\s+[ÚU]nico\s+Ordenado"
    r")",
    re.I,
)

SELF_LAW_RE = re.compile(
    r"^\s*(?:del\s+presente\s+(?:C[óo]digo|Reglamento|Texto|Decreto|T[íi]tulo|Cap[íi]tulo)|"
    r"de\s+(?:la\s+presente|esta)\s+(?:Ley|Constituci[óo]n|norma|Ordenanza)|"
    r"de\s+este\s+(?:C[óo]digo|Reglamento|T[íi]tulo|Cap[íi]tulo))",
    re.I,
)

PARENT_LAW_TAIL_RE = re.compile(
    r"^\s*(?:de\s+la\s+Ley\b(?!\s*(?:N\s*[\.°º]|\d|Org[aá]nica|General|Marco|del\s+Procedimiento|de\s+)))",
    re.I,
)

GENERIC_REG_TAIL_RE = re.compile(
    r"^\s*(?:del\s+[Rr]eglamento\b|de\s+su\s+[Rr]eglamento\b|de\s+la\s+ley\s+de\s+la\s+materia\b|de\s+la\s+norma\s+|del\s+anexo\b)",
    re.I,
)

TUO_SOURCE_NOTE_RE = re.compile(r"\(\s*Texto\s+(?:seg[úu]n|modificado|incorporado)", re.I)

# `delito(s) previsto(s) en el artículo N`: a criminal offense. When the citing law has no article N, the
# offense is the one typified in the Código Penal (e.g. `delito previsto en el artículo 108-B` in the Código Procesal Penal).
CRIME_LIST_ITEM = (
    r"(?:\d+(?:-[A-Z0-9]+)?(?:\.\d+)*|(?:primer|segundo|tercer|cuarto|quinto|[úu]ltimo)\s+p[aá]rrafo"
    r"|(?:numeral|inciso|literal)\s+[\w\.]+\)?|p[aá]rrafos?)"
)
CRIME_CTX_RE = re.compile(
    r"\b(?:delitos?|delictiv[oa]s?)\s+(?:previstos?|tipificados?|contemplados?|sancionados?|regulados?|descritos?|comprendidos?)\s+"
    r"(?:en\s+)?(?:el\s+|los\s+)?(?:art[ií]culos?\s+)?"
    r"(?:" + CRIME_LIST_ITEM + r"(?:\s*,\s*|\s+[yo]\s+|\s+(?:del|de\s+los|de\s+la)\s+|\s+))*(?:el\s+|los\s+|del\s+)?$",
    re.I,
)

# The text itself states that the cited article is no longer in force (`el artículo 713 del Código Procesal Civil
# fue derogado por ...`, `el derogado artículo 5`): an explanatory remark, not a live remission.
DECLARED_REPEALED_TAIL_RE = re.compile(
    r"^(?:\s*(?:de\s+la|del|de)\s+[^.;,\n]{0,90}?)?\s*,?\s*(?:(?:fue|fueron|ha\s+sido|han\s+sido|hab[ií]an?\s+sido|qued[óo]|quedaron)\s+derogad|derogad[oa]s?\s+(?:por|mediante)\b)",
    re.I,
)
DECLARED_REPEALED_PRE_RE = re.compile(r"\b(?:el|los|del|al)\s+derogados?\s+$", re.I)


def build_law_patterns(catalog: dict) -> list[tuple[str, re.Pattern]]:
    """Dynamically build citation regexes for every national norm in catalog/pilot.json."""
    patterns: list[tuple[str, re.Pattern]] = []
    for norm in catalog["norms"]:
        if norm.get("tier") == "regional":
            continue
        lid = norm["id"]
        parts: list[str] = []
        kind = norm["kind"]
        num = re.escape(norm["number"])
        if kind in ("LEY", "LEY ORGANICA"):
            parts.append(rf"\bLey\s+(?:Org[aá]nica\s+)?{NUM_OPT}{num}\b")
        elif kind == "DECRETO LEGISLATIVO":
            parts.append(rf"\b(?:Decreto\s+Legislativo|D\.?\s*Leg\.?|D\.?\s*L\.?)\s+{NUM_OPT}{num}\b")
        elif kind == "DECRETO SUPREMO":
            parts.append(rf"\b(?:Decreto\s+Supremo|D\.?\s*S\.?)\s+{NUM_OPT}{num}\b")
        elif kind == "RESOLUCION MINISTERIAL":
            parts.append(rf"\b(?:Resoluci[óo]n\s+Ministerial|R\.?\s*M\.?)\s+{NUM_OPT}{num}\b")

        for alias in norm.get("aliases") or []:
            # Skip bare "Ley 29733" if already covered with NUM_OPT
            m_ley = re.match(r"^(Ley|Decreto Legislativo|Decreto Supremo)\s+([\d\-A-Z]+)$", alias, re.I)
            if m_ley:
                pref = m_ley.group(1)
                n_esc = re.escape(m_ley.group(2))
                if pref.lower() == "ley":
                    parts.append(rf"\bLey\s+{NUM_OPT}{n_esc}\b")
                elif "legislativo" in pref.lower():
                    parts.append(rf"\b(?:Decreto\s+Legislativo|D\.?\s*Leg\.?)\s+{NUM_OPT}{n_esc}\b")
                else:
                    parts.append(rf"\b(?:Decreto\s+Supremo|D\.?\s*S\.?)\s+{NUM_OPT}{n_esc}\b")
            else:
                parts.append(r"\b" + r"\s+".join(re.escape(w) for w in alias.split()) + r"\b")

        if parts:
            # Prefer longer aliases first
            patterns.append((lid, re.compile("|".join(dict.fromkeys(parts)), re.I)))
    return patterns


# Exported fallback patterns for py/lint.py
LAW_MENTION_PATTERNS: list[tuple[str, re.Pattern]] = build_law_patterns(
    json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
)


def make_quote(text: str, start: int, end: int, pad: int = 35) -> tuple[str, int]:
    line_start = text.rfind("\n", 0, start) + 1
    line_end = text.find("\n", end)
    if line_end == -1:
        line_end = len(text)
    q_start = max(line_start, start - pad)
    q_end = min(line_end, end + pad)
    while q_start > line_start and text[q_start - 1] not in " \t":
        q_start -= 1
    while q_end < line_end and text[q_end] not in " \t":
        q_end += 1
    return text[q_start:q_end], q_start


def resolve_target_law(
    src_law: dict, tail: str, patterns: list[tuple[str, re.Pattern]] | None = None
) -> tuple[str | None, str]:
    pats = patterns if patterns is not None else LAW_MENTION_PATTERNS
    head = tail[:80]

    if SELF_LAW_RE.match(head):
        return src_law["id"], "internal"

    # Skip "del Reglamento del Decreto Legislativo ..." / "del Reglamento de la Ley ..." unless that Reglamento itself is named
    if re.match(r"^[\s,]*(?:numeral\s+[\d\.]+(?:\))?|inciso\s+[\w]+(?:\))?|literal\s+[a-z](?:\))?)?[\s,]*del\s+Reglamento\s+de(?:l|\s+la)\s+", head, re.I):
        return None, "external_out_of_catalog"

    near_tail = tail[:95]
    if re.match(LEAD_ITEMS + r"(?:de\s+la\s+|del\s+|de\s+)", near_tail, re.I):
        # Find earliest matching law in near_tail so "artículo 252 del TUO de la Ley 27444, aprobado por D.S. 004-2019-JUS"
        # resolves to the first named law (DS-006-2026-JUS for Ley 27444), while repealedLaw scan catches DS-004-2019-JUS!
        best: tuple[int, str] | None = None
        for lid, pat in pats:
            m_law = pat.search(near_tail)
            if m_law and m_law.start() < 60:
                if best is None or m_law.start() < best[0]:
                    best = (m_law.start(), lid)
        if best is not None:
            lid = best[1]
            return lid, ("internal" if lid == src_law["id"] else "external_in_catalog")

    if src_law.get("parent_law") and PARENT_LAW_TAIL_RE.match(head):
        return src_law["parent_law"], "external_in_catalog"

    if EXTERNAL_OTHER_LAW_RE.match(head) or GENERIC_REG_TAIL_RE.match(head):
        return None, "external_out_of_catalog"

    if re.match(r"^\s*del\s+T[íi]tulo\s+Preliminar\b", head, re.I):
        return src_law["id"], "internal_tp"

    # In regional ordinances' PREAMBULO, bare "artículo X" without law name is ambiguous; skip unless law named.
    if src_law.get("id", "").startswith("OR-"):
        return None, "external_out_of_catalog"

    return src_law["id"], "internal"


def extract_all() -> dict:
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    patterns = build_law_patterns(catalog)
    pat_map = dict(patterns)

    laws: dict[str, dict] = {}
    art_index: dict[str, dict[str, tuple[int, dict]]] = {}

    for norm in catalog["norms"]:
        p = PARSED_DIR / f"{norm['id']}.json"
        law = json.loads(p.read_text(encoding="utf-8"))
        laws[norm["id"]] = law
        idx_map: dict[str, tuple[int, dict]] = {}
        for i, art in enumerate(law["articles"]):
            if art["num"] not in idx_map:
                idx_map[art["num"]] = (i, art)
        art_index[norm["id"]] = idx_map

    resolved_live: list[dict] = []
    failed_refs: list[dict] = []
    repealed_law_mentions: list[dict] = []
    skipped_out_of_catalog = 0
    skipped_declared_repealed = 0
    penal_code = next((pid for pid, pat in patterns if pat.fullmatch("Código Penal")), None)

    for lid, law in laws.items():
        if law["status"] != "inForce":
            continue

        arts = law["articles"]
        for a_idx, art in enumerate(arts):
            if art["status"] != "inForce":
                continue
            text = art["text"]
            m_lead = re.match(r"^Art[ií]culo\s+[\w\-]+[\.\-:\s]*", text, re.I)
            body_offset = m_lead.end() if m_lead else 0

            # 1. Explicit article references (`artículo N`)
            for m in ART_SINGLE_RE.finditer(text, body_offset):
                ctx_before = text[max(0, m.start() - 55) : m.start()]
                if TUO_SOURCE_NOTE_RE.search(ctx_before):
                    continue
                if re.search(r'[“"«]\s*$', ctx_before):
                    continue
                if re.search(
                    r"\b(?:derogad|modificad|sustituid|incorporad|anterior\s+Ley|texto\s+anterior|de\s+acuerdo\s+al\s+derogado)\b",
                    ctx_before,
                    re.I,
                ):
                    continue

                raw_num = m.group(1).upper()
                tail = m.group("tail") or ""
                lead = text[max(0, m.start() - 120) : m.start() + m.group(0).lower().index("art")]
                if re.match(r"^\s*(?:de\s+la\s+secci[óo]n|del\s+anexo|del\s+tratado|del\s+convenio|del\s+acuerdo|del\s+estatuto)", tail, re.I):
                    skipped_out_of_catalog += 1
                    continue
                if DECLARED_REPEALED_TAIL_RE.match(tail) or DECLARED_REPEALED_PRE_RE.search(lead):
                    skipped_declared_repealed += 1
                    continue

                dst_id, res_kind = resolve_target_law(law, tail, patterns)
                if dst_id is None:
                    skipped_out_of_catalog += 1
                    continue
                if res_kind == "internal_tp":
                    continue
                if (
                    res_kind == "internal"
                    and penal_code
                    and dst_id != penal_code
                    and raw_num not in art_index[dst_id]
                    and CRIME_CTX_RE.search(lead)
                ):
                    dst_id, res_kind = penal_code, "external_in_catalog"

                dst_law = laws[dst_id]
                dst_map = art_index[dst_id]
                quote, q_pos = make_quote(
                    text, m.start(), min(len(text), m.start() + len(m.group(0)) - len(tail) + 40)
                )

                if dst_law["status"] == "repealed":
                    failed_refs.append(
                        {
                            "kind": "repealedLaw",
                            "src_law": lid,
                            "src_art": art["num"],
                            "src_art_idx": a_idx,
                            "dst_law": dst_id,
                            "dst_art": raw_num,
                            "quote": quote,
                            "pos": q_pos,
                            "reason": f"Cites {dst_law['short_name']} (repealed by {dst_law.get('repealed_by')})",
                        }
                    )
                    continue

                if raw_num in dst_map:
                    dst_idx, dst_art = dst_map[raw_num]
                    if dst_art["status"] == "inForce":
                        resolved_live.append(
                            {
                                "src_law": lid,
                                "src_art": art["num"],
                                "src_art_idx": a_idx,
                                "dst_law": dst_id,
                                "dst_art_idx": dst_idx,
                                "dst_art_num": raw_num,
                                "kind": res_kind,
                            }
                        )
                    else:
                        failed_refs.append(
                            {
                                "kind": "repealedArt",
                                "src_law": lid,
                                "src_art": art["num"],
                                "src_art_idx": a_idx,
                                "dst_law": dst_id,
                                "dst_art": raw_num,
                                "dst_art_idx": dst_idx,
                                "quote": quote,
                                "pos": q_pos,
                                "reason": f"Cites Art. {raw_num} of {dst_id}, which is repealed in SPIJ",
                            }
                        )
                else:
                    wide_after = text[m.end() - len(tail) : min(len(text), m.end() - len(tail) + 140)]
                    if res_kind == "internal" and re.search(
                        r"\b(?:Ley\s+N|Decreto\s+(?:Legislativo|Supremo|Ley|de\s+Urgencia)|C[óo]digo\s+|Reglamento\s+de|Texto\s+[ÚU]nico)\b",
                        wide_after,
                        re.I,
                    ):
                        skipped_out_of_catalog += 1
                        continue
                    failed_refs.append(
                        {
                            "kind": "missingArt",
                            "src_law": lid,
                            "src_art": art["num"],
                            "src_art_idx": a_idx,
                            "dst_law": dst_id,
                            "dst_art": raw_num,
                            "quote": quote,
                            "pos": q_pos,
                            "reason": f"Cites Art. {raw_num} of {dst_id}, which does not exist in {dst_id}",
                        }
                    )

            # 2. Relative references (`artículo anterior`, `artículo precedente`, `artículo siguiente`)
            if not lid.startswith("OR-"):
                for m in REL_REF_RE.finditer(text, body_offset):
                    direction = m.group("dir").lower()
                    target_idx = a_idx - 1 if direction in ("anterior", "precedente") else a_idx + 1
                    quote, q_pos = make_quote(text, m.start(), m.end())
                    if 0 <= target_idx < len(arts):
                        target_art = arts[target_idx]
                        if target_art["status"] == "inForce":
                            resolved_live.append(
                                {
                                    "src_law": lid,
                                    "src_art": art["num"],
                                    "src_art_idx": a_idx,
                                    "dst_law": lid,
                                    "dst_art_idx": target_idx,
                                    "dst_art_num": target_art["num"],
                                    "kind": f"relative_{direction}",
                                }
                            )
                        else:
                            failed_refs.append(
                                {
                                    "kind": "repealedArt",
                                    "src_law": lid,
                                    "src_art": art["num"],
                                    "src_art_idx": a_idx,
                                    "dst_law": lid,
                                    "dst_art": target_art["num"],
                                    "dst_art_idx": target_idx,
                                    "quote": quote,
                                    "pos": q_pos,
                                    "reason": f"Relative '{m.group(0)}' points to Art. {target_art['num']} of {lid}, which is repealed",
                                }
                            )

            # 3. Direct bare mentions of explicitly repealed catalog laws (`DS-004-2019-JUS`, `LEY-30225`, `DS-082-2019-EF`)
            for rep_id in ("DS-004-2019-JUS", "LEY-30225", "DS-082-2019-EF"):
                pat = pat_map.get(rep_id)
                if not pat:
                    continue
                for m in pat.finditer(text, body_offset):
                    ctx = text[max(0, m.start() - 55) : min(len(text), m.end() + 55)]
                    if re.search(
                        r"\b(?:derogad|reemplazad|sustituid|anterior|hasta\s+la\s+entrada\s+en\s+vigencia)\b",
                        ctx,
                        re.I,
                    ):
                        continue
                    quote, q_pos = make_quote(text, m.start(), m.end())
                    repealed_law_mentions.append(
                        {
                            "kind": "repealedLaw",
                            "src_law": lid,
                            "src_art": art["num"],
                            "src_art_idx": a_idx,
                            "dst_law": rep_id,
                            "dst_art": "",
                            "quote": quote,
                            "pos": q_pos,
                            "reason": f"In-force article cites {laws[rep_id]['short_name']} (repealed by {laws[rep_id].get('repealed_by')})",
                        }
                    )

    seen_live: set[tuple] = set()
    dedup_live: list[dict] = []
    for r in resolved_live:
        key = (r["src_law"], r["src_art"], r["dst_law"], r["dst_art_idx"])
        if key not in seen_live:
            seen_live.add(key)
            dedup_live.append(r)

    all_failed = failed_refs + repealed_law_mentions
    seen_fail: set[tuple] = set()
    dedup_fail: list[dict] = []
    for f in all_failed:
        key = (f["kind"], f["src_law"], f["src_art"], f["dst_law"], f["dst_art"], f["pos"])
        if key not in seen_fail:
            seen_fail.add(key)
            dedup_fail.append(f)

    out = {
        "resolved_live_count": len(dedup_live),
        "failed_refs_count": len(dedup_fail),
        "skipped_out_of_catalog": skipped_out_of_catalog,
        "skipped_declared_repealed": skipped_declared_repealed,
        "resolved_live": dedup_live,
        "failed_refs": dedup_fail,
    }
    REFS_PATH.write_text(json.dumps(out, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(
        f"Refs extracted: live_proved_candidates={len(dedup_live)}, "
        f"failed_ref_candidates={len(dedup_fail)}, out_of_catalog_skipped={skipped_out_of_catalog}, "
        f"declared_repealed_skipped={skipped_declared_repealed}"
    )
    return out


if __name__ == "__main__":
    extract_all()
