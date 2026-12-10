#!/usr/bin/env python3
"""Parse official MINJUSDH SPIJ HTML into clean structured Peruvian statutory JSON.

Key SPIJ HTML conventions handled explicitly:
1. Superseded historical wording in live norms is rendered in italics (`<i>` or
   `font-style: italic`) immediately before `(*) Artículo modificado por ...`.
2. Editorial notes (`(*)`, `(**)`, `CONCORDANCIAS:`, `Enlace Web:`, `JURISPRUDENCIA:`)
   are separated from statutory prose and mined for derogation/modification markers.
3. Supreme Decrees / Legislative Decrees that approve a Código, TUO, or Reglamento
   carry a short promulgatory wrapper (`Artículo 1.- Objeto`, `Publicación`, `Refrendo`)
   before the main body (`TÍTULO PRELIMINAR`, `CÓDIGO CIVIL`, `TEXTO ÚNICO ORDENADO`,
   `REGLAMENTO`). We separate the wrapper from the main body articles.
4. `DISPOSICIONES COMPLEMENTARIAS` (Finales, Transitorias, Modificatorias, Derogatorias)
   often quote articles of *other* laws inside Modificatorias; we parse them into a
   dedicated section so external quoted articles never pollute the law's article tree.
"""

from __future__ import annotations

import html
import json
import re
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CATALOG_PATH = ROOT / "catalog" / "pilot.json"
RAW_DIR = ROOT / "data" / "raw"
PARSED_DIR = ROOT / "data" / "parsed"

EDITORIAL_RE = re.compile(
    r"^(?:\(\*+\)|\(\d+\)\s*(?:De\s+conformidad\s+con|Art[ií]culo\s+(?:modificad|sustituid|derogad|incorporad)|Inciso\s+(?:modificad|sustituid|derogad|incorporad)|Numeral\s+(?:modificad|sustituid|derogad|incorporad)|P[aá]rrafo\s+(?:modificad|sustituid|derogad|incorporad)|T[ií]tulo\s+(?:modificad|sustituid)|Texto\s+seg[úu]n|Ver\s+)|CONCORDANCIAS?\s*(?::|NORMATIVA|AL\s+)?|Enlace\s+Web\s*:|JURISPRUDENCIA(?:\s+DE\s+LA\s+CORTE.*|\s+VINCULANTE.*)?$|SENTENCIAS\s+EN\s+CASACI[ÓO]N|PROCESOS\s+CONSTITUCIONALES$|NOTA\s+SPIJ|SEPARATA\s+ESPECIAL|\(SEPARATA\s+ESPECIAL\)|CAS\.\s+\d+)",
    re.I,
)

ORDINALS_MAP: dict[str, str] = {
    "DECIMOPRIMERO": "11", "DÉCIMO PRIMERO": "11", "DECIMO PRIMERO": "11", "UNDECIMO": "11", "UNDÉCIMO": "11",
    "DECIMOSEGUNDO": "12", "DÉCIMO SEGUNDO": "12", "DECIMO SEGUNDO": "12", "DUODECIMO": "12", "DUODÉCIMO": "12",
    "DECIMOTERCERO": "13", "DÉCIMO TERCERO": "13", "DECIMO TERCERO": "13",
    "DECIMOCUARTO": "14", "DÉCIMO CUARTO": "14", "DECIMO CUARTO": "14",
    "DECIMOQUINTO": "15", "DÉCIMO QUINTO": "15", "DECIMO QUINTO": "15",
    "DECIMOSEXTO": "16", "DÉCIMO SEXTO": "16", "DECIMO SEXTO": "16",
    "DECIMOSEPTIMO": "17", "DÉCIMO SÉPTIMO": "17", "DECIMO SEPTIMO": "17",
    "DECIMOCTAVO": "18", "DÉCIMO OCTAVO": "18", "DECIMO OCTAVO": "18",
    "DECIMONOVENO": "19", "DÉCIMO NOVENO": "19", "DECIMO NOVENO": "19",
    "VIGESIMO": "20", "VIGÉSIMO": "20",
    "PRIMERO": "1", "PRIMERA": "1",
    "SEGUNDO": "2", "SEGUNDA": "2",
    "TERCERO": "3", "TERCERA": "3",
    "CUARTO": "4", "CUARTA": "4",
    "QUINTO": "5", "QUINTA": "5",
    "SEXTO": "6", "SEXTA": "6",
    "SEPTIMO": "7", "SÉPTIMO": "7", "SEPTIMA": "7", "SÉPTIMA": "7",
    "OCTAVO": "8", "OCTAVA": "8",
    "NOVENO": "9", "NOVENA": "9",
    "DECIMO": "10", "DÉCIMO": "10", "DECIMA": "10", "DÉCIMA": "10",
}

ORDINAL_ALT = "|".join(re.escape(k) for k in sorted(ORDINALS_MAP.keys(), key=len, reverse=True))

# Match Peruvian article headings (optional TUO footnote `(10)` and optional opening quote for SPIJ modified blocks).
ART_HDR_RE = re.compile(
    r'^(?:\(\d+\)\s*)?[“"«]?\s*(?:Art[ií]culo|ART[IÍ]CULO)\s+'
    r'(?:(?P<ordinal>' + ORDINAL_ALT + r')\b|'
    r'(?P<roman>[IVXLCDM]+)|'
    r'(?P<num>\d+(?:\s*-\s*[A-Z0-9]+|\s*(?:°|º)?\s*(?:bis|ter|qu[aá]ter))?)|'
    r'(?P<unico>[ÚU]nico))\s*'
    r'(?:[°ºo])?\s*(?:\.-|-|\.|(?:\s*:\s*)|(?=\s+[A-ZÁÉÍÓÚÑ])|$)',
    re.I,
)

NON_ART_START_RE = re.compile(
    r'^(?:\(\d+\)\s*)?[“"«]?\s*(?:Art[ií]culo|ART[IÍ]CULO)\s+(?:derogado|modificado|incorporado|sustituido|vigente|adicionado|suprimido|del|de|anterior|siguiente|precedente|citado|referido)\b',
    re.I,
)

DEROG_ART_NOTE_RE = re.compile(
    r"^(?:\(\*+\)|\(\d+\))\s*Art[ií]culo\s+derogad[oa]\b|^\(\s*Art[ií]culo\s+derogad[oa]\b",
    re.I,
)

MOD_FOLLOWS_RE = re.compile(
    r"^(?:\(\*+\)|\(\d+\)).*?(?:modificad|sustituid|incorporad|adicionad).*?(?:texto\s+es\s+el\s+siguiente|siguiente\s+texto|quedando\s+redactad|texto\s+vigente)",
    re.I,
)

COMPLEMENTARY_HDR_RE = re.compile(
    r"^DISPOSICIONES\s+COMPLEMENTARIAS\b|^DISPOSICIONES\s+FINALES\b|^DISPOSICIONES\s+TRANSITORIAS\b|^DISPOSICI[ÓO]N\s+COMPLEMENTARIA\b",
    re.I,
)

SPIJ_APPENDIX_RE = re.compile(
    r"^CUADRO\s+DE\s+MODIFICACIONES\b",
    re.I,
)

MAIN_BODY_START_RE = re.compile(
    r"^(?:TEXTO\s+[ÚU]NICO\s+ORDENADO\s+DE\s+LA\s+LEY|REGLAMENTO\s+DE\s+LA\s+LEY|C[ÓO]DIGO\s+CIVIL|T[ÍI]TULO\s+PRELIMINAR)\b",
    re.I,
)

SUB_NUM_RE = re.compile(r"^(\d+(?:\.\d+)?)\s*[\.\)-]\s+")
SUB_LIT_RE = re.compile(r"^([a-zñ])\s*[\)\.]\s+")

ROMAN_VALID_RE = re.compile(r"^(?:X|IX|IV|V?I{0,3}|XI{1,3}|XIV|XV)$")


class SpijBlockExtractor(HTMLParser):
    """Walk SPIJ HTML and emit normalized text blocks tagged with italic/bold ratios."""

    BLOCK_TAGS = {"p", "div", "tr", "li", "h1", "h2", "h3", "h4", "h5", "h6", "br", "hr"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.blocks: list[dict] = []
        self._buf: list[str] = []
        self._italic_depth = 0
        self._bold_depth = 0
        self._it_chars = 0
        self._norm_chars = 0
        self._bd_chars = 0
        self._stack: list[tuple[str, bool, bool]] = []

    def _flush(self) -> None:
        raw = "".join(self._buf)
        raw = html.unescape(raw).replace("\xa0", " ").replace("\u200b", "")
        text = re.sub(r"[ \t\r\n]+", " ", raw).strip()
        if text:
            total = self._it_chars + self._norm_chars
            it_ratio = (self._it_chars / total) if total > 0 else 0.0
            bd_ratio = (self._bd_chars / total) if total > 0 else 0.0
            self.blocks.append(
                {
                    "text": text,
                    "italic": it_ratio >= 0.72,
                    "bold": bd_ratio >= 0.75,
                }
            )
        self._buf = []
        self._it_chars = 0
        self._norm_chars = 0
        self._bd_chars = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()
        ad = dict(attrs)
        style = (ad.get("style") or "").lower()
        is_it = t in ("i", "em") or ("font-style" in style and "italic" in style)
        is_bd = t in ("b", "strong") or ("font-weight" in style and ("bold" in style or "700" in style))
        if t in self.BLOCK_TAGS:
            self._flush()
        if t not in ("br", "hr", "img", "meta", "link", "input"):
            self._stack.append((t, is_it, is_bd))
            if is_it:
                self._italic_depth += 1
            if is_bd:
                self._bold_depth += 1

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t in self.BLOCK_TAGS:
            self._flush()
        for idx in range(len(self._stack) - 1, -1, -1):
            st, is_it, is_bd = self._stack[idx]
            if st == t:
                self._stack.pop(idx)
                if is_it:
                    self._italic_depth = max(0, self._italic_depth - 1)
                if is_bd:
                    self._bold_depth = max(0, self._bold_depth - 1)
                break

    def handle_data(self, data: str) -> None:
        s = data.strip()
        if s:
            n = len(s)
            if self._italic_depth > 0:
                self._it_chars += n
            else:
                self._norm_chars += n
            if self._bold_depth > 0:
                self._bd_chars += n
        self._buf.append(data)

    def close(self) -> None:
        super().close()
        self._flush()


def normalize_art_num(m: re.Match) -> str | None:
    if m.groupdict().get("ordinal"):
        return ORDINALS_MAP.get(m.group("ordinal").upper())
    if m.group("roman"):
        r = m.group("roman").upper()
        if not ROMAN_VALID_RE.match(r):
            return None
        return f"TP-{r}"
    if m.group("unico"):
        return "UNICO"
    raw = m.group("num")
    if not raw:
        return None
    norm = re.sub(r"\s*-\s*", "-", raw.strip().upper())
    norm = re.sub(r"[°º]", "", norm)
    norm = re.sub(r"\s+", "-", norm)
    return norm


def clean_heading_quote(text: str) -> str:
    """Strip SPIJ editorial outer quotes wrapping a modified article block."""
    s = text.strip()
    if s and s[0] in '“"«':
        s = s[1:].lstrip()
    if s and s[-1] in '”"»':
        # Only strip trailing quote if unmatched (no opener left inside)
        open_map = {"”": "“", '"': '"', "»": "«"}
        op = open_map[s[-1]]
        if op == '"':
            if s.count('"') % 2 == 1:
                s = s[:-1].rstrip()
        else:
            if s.count(s[-1]) > s.count(op):
                s = s[:-1].rstrip()
    return s


def extract_subdivisions(lines: list[str]) -> list[tuple[str, str]]:
    """Extract top-level numbered/lettered subdivisions from article lines."""
    subs: list[tuple[str, str]] = []
    seen: set[str] = set()
    for ln in lines:
        m_num = SUB_NUM_RE.match(ln)
        if m_num:
            key = m_num.group(1)
            if key not in seen:
                seen.add(key)
                subs.append((key, "inForce"))
            continue
        m_lit = SUB_LIT_RE.match(ln)
        if m_lit:
            key = m_lit.group(1)
            if key not in seen:
                seen.add(key)
                subs.append((key, "inForce"))
    return subs


def parse_norm_html(norm_meta: dict, raw_data: dict) -> dict:
    is_repealed_law = norm_meta["status"] == "repealed"
    html_text = raw_data.get("textoCompleto") or ""
    ex = SpijBlockExtractor()
    ex.feed(html_text)
    ex.close()
    blocks = ex.blocks

    # Step 1: Detect promulgatory wrapper boundary for DS / DL that approve a Code, TUO, or Reglamento.
    body_start_idx = 0
    seen_wrapper_art = False
    for idx, blk in enumerate(blocks):
        if idx > 800:
            break
        t = blk["text"]
        if not is_repealed_law and blk["italic"]:
            continue
        if EDITORIAL_RE.match(t):
            continue
        if not seen_wrapper_art:
            m = ART_HDR_RE.match(t)
            if m and not NON_ART_START_RE.match(t) and normalize_art_num(m) in ("1", "UNICO"):
                if idx < 180:
                    seen_wrapper_art = True
        else:
            if MAIN_BODY_START_RE.match(t) and "(Art" not in t and "(art" not in t:
                for j in range(idx + 1, min(len(blocks), idx + 80)):
                    t2 = blocks[j]["text"]
                    if not is_repealed_law and blocks[j]["italic"]:
                        continue
                    m2 = ART_HDR_RE.match(t2)
                    if m2 and not NON_ART_START_RE.match(t2):
                        num2 = normalize_art_num(m2)
                        if num2 in ("TP-I", "1"):
                            body_start_idx = idx
                            break
                if body_start_idx > 0:
                    break

    # Step 2: Walk blocks from body_start_idx until DISPOSICIONES COMPLEMENTARIAS.
    articles: list[dict] = []
    comp_lines: list[str] = []
    preamble_lines: list[str] = []
    in_comp = False
    is_regional = norm_meta.get("tier") == "regional"
    current_art: dict | None = None
    last_italic_art_num: str | None = None
    expecting_modified_window = 0
    in_concordancias = False
    conc_paren_balance = 0
    editorial_notes_count = 0
    italic_skipped_count = 0

    def finalize_current() -> None:
        nonlocal current_art
        if current_art is None:
            return
        body_lines = current_art["lines"]
        # If SPIJ wrapped this modified/incorporated article in outer quotes `“...”` or `"..."`,
        # we stripped the opening quote on line 0; strip the matching trailing quote on the last line too.
        if current_art.pop("quoted_block", False) and body_lines:
            last = body_lines[-1].rstrip()
            last = re.sub(r"\s*\(\*+\)\s*$", "", last).rstrip()
            if last and last[-1] in '”"»':
                open_map = {"”": "“", '"': '"', "»": "«"}
                op = open_map[last[-1]]
                joined = "\n".join(body_lines)
                if (op == '"' and joined.count('"') % 2 == 1) or (op != '"' and joined.count(last[-1]) > joined.count(op)):
                    body_lines[-1] = last[:-1].rstrip()
        full_text = "\n".join(body_lines).strip()
        if re.search(r"^\s*(?:Art[ií]culo\s+[\w\-]+[\.\-:\s]*)?(?:\(\s*)?(?:Derogado|DEROGADO)\b", full_text):
            current_art["status"] = "repealed"
        elif is_repealed_law:
            current_art["status"] = "repealed"
        current_art["text"] = full_text
        current_art["subs"] = extract_subdivisions(body_lines[1:]) if current_art["status"] == "inForce" else []
        del current_art["lines"]
        articles.append(current_art)
        current_art = None

    body_blocks = blocks[body_start_idx:]
    for rel_i, blk in enumerate(body_blocks):
        t = blk["text"]
        is_it = blk["italic"]

        # Stop cleanly at SPIJ post-statute modification tables (`CUADRO DE MODIFICACIONES`)
        if len(articles) >= 50 and SPIJ_APPENDIX_RE.match(t):
            finalize_current()
            break

        # Check entry into Disposiciones Complementarias (only after main articles started,
        # and not if followed immediately by continuing numbered main articles like CC Art. 2112).
        if not in_comp and len(articles) >= 10 and not EDITORIAL_RE.match(t) and (is_repealed_law or not is_it):
            if COMPLEMENTARY_HDR_RE.match(t) and len(t) < 120 and "(Art" not in t and "(Primera" not in t:
                next_is_numbered_art = False
                seen_non_ed = 0
                for nxt in body_blocks[rel_i + 1 : rel_i + 15]:
                    nt = nxt["text"]
                    if EDITORIAL_RE.match(nt) or (not is_repealed_law and nxt["italic"]):
                        continue
                    seen_non_ed += 1
                    m_nxt = ART_HDR_RE.match(nt)
                    if m_nxt and not NON_ART_START_RE.match(nt) and m_nxt.group("num"):
                        next_is_numbered_art = True
                        break
                    if seen_non_ed >= 4:
                        break
                if not next_is_numbered_art:
                    finalize_current()
                    in_comp = True
                    comp_lines.append(t)
                    continue

        if in_comp:
            if not EDITORIAL_RE.match(t) and (is_repealed_law or not is_it):
                comp_lines.append(t)
            continue

        # Handle SPIJ editorial notes (`(*)`, `CONCORDANCIAS:`, etc.)
        if EDITORIAL_RE.match(t):
            editorial_notes_count += 1
            if re.match(r"^CONCORDANCIAS\s*:", t, re.I):
                in_concordancias = True
                conc_paren_balance = t.count("(") - t.count(")")
            else:
                in_concordancias = False
                conc_paren_balance = 0
            if DEROG_ART_NOTE_RE.match(t):
                if last_italic_art_num is not None:
                    if not any(a["num"] == last_italic_art_num for a in articles) and (
                        current_art is None or current_art["num"] != last_italic_art_num
                    ):
                        finalize_current()
                        articles.append(
                            {
                                "num": last_italic_art_num,
                                "header": f"Artículo {last_italic_art_num} (derogado)",
                                "status": "repealed",
                                "text": t,
                                "subs": [],
                                "note": t,
                            }
                        )
                    elif current_art is not None and current_art["num"] == last_italic_art_num:
                        current_art["status"] = "repealed"
                        current_art["note"] = t
                    last_italic_art_num = None
                elif current_art is not None:
                    current_art["status"] = "repealed"
                    current_art["note"] = t
            elif MOD_FOLLOWS_RE.match(t) or re.match(r"^\(\*+\).*?(?:modificad|incorporar|sustituid)", t, re.I):
                expecting_modified_window = 5
            continue

        # Skip continuation lines of CONCORDANCIAS blocks (including wrapped/duplicated parenthetical tails)
        if in_concordancias:
            is_conc_tail = (
                conc_paren_balance > 0
                or re.match(r"^(?:R\.|D\.S\.|D\.L\.|D\.U\.|Ley\s+N|Resoluci[óo]n|Acuerdo|Directiva|Circular)", t, re.I)
                or (t and t[0].islower() and t.endswith(")"))
            )
            if is_conc_tail:
                conc_paren_balance = max(0, conc_paren_balance + t.count("(") - t.count(")"))
                editorial_notes_count += 1
                continue
            in_concordancias = False

        # Handle italic blocks in live laws: superseded historical text!
        if not is_repealed_law and is_it:
            italic_skipped_count += 1
            m_it = ART_HDR_RE.match(t)
            if m_it and not NON_ART_START_RE.match(t):
                num_it = normalize_art_num(m_it)
                if num_it is not None:
                    last_italic_art_num = num_it
            continue

        starts_quoted = bool(t) and t[0] in '“"«'
        m = ART_HDR_RE.match(t)
        if m and not NON_ART_START_RE.match(t):
            art_num = normalize_art_num(m)
            if art_num is not None and not re.match(
                r'^[“"«]?\s*Art[ií]culo\s+[\w\-]+\s+de\s+la\s+(?:Ley|Constituci[óo]n|presente)', t, re.I
            ):
                # Allow quoted headings when:
                # (a) immediately following `(*) Artículo modificado por ...`, OR
                # (b) newly incorporated article (`-A`, `-B`, ...) or re-incorporated article replacing a repealed one
                #     (in SPIJ, `(*) Artículo incorporado por...` appears *after* the quoted block!)
                replaces_repealed = any(a["num"] == art_num and a["status"] == "repealed" for a in articles)
                is_incorporated_heading = starts_quoted and (
                    "-" in art_num or replaces_repealed or not any(a["num"] == art_num for a in articles)
                )
                if not starts_quoted or expecting_modified_window > 0 or is_incorporated_heading:
                    cleaned = clean_heading_quote(t) if starts_quoted else t
                    if expecting_modified_window > 0 and current_art is not None and current_art["num"] == art_num:
                        current_art = {
                            "num": art_num,
                            "header": cleaned[:160],
                            "status": "repealed" if is_repealed_law else "inForce",
                            "lines": [cleaned],
                            "quoted_block": starts_quoted,
                        }
                    else:
                        finalize_current()
                        if expecting_modified_window > 0 or replaces_repealed:
                            articles = [a for a in articles if a["num"] != art_num]
                        current_art = {
                            "num": art_num,
                            "header": cleaned[:160],
                            "status": "repealed" if is_repealed_law else "inForce",
                            "lines": [cleaned],
                            "quoted_block": starts_quoted,
                        }
                    last_italic_art_num = None
                    expecting_modified_window = 0
                    continue

        if DEROG_ART_NOTE_RE.match(t) and current_art is not None:
            current_art["status"] = "repealed"
            current_art["note"] = t
            continue

        if current_art is not None:
            if re.match(
                r"^(?:LIBRO|SECCI[ÓO]N|T[ÍI]TULO|CAP[ÍI]TULO|SUBCAP[ÍI]TULO)\s+[IVXLCDM0-9]+\b",
                t,
            ) and len(t) < 100:
                continue
            line = clean_heading_quote(t) if expecting_modified_window > 0 and starts_quoted else t
            if expecting_modified_window > 0:
                expecting_modified_window -= 1
            line = re.sub(r"\s*\(\*+\)\s*$", "", line).strip()
            if line:
                current_art["lines"].append(line)
        elif expecting_modified_window > 0:
            expecting_modified_window -= 1
        elif is_regional and not articles and t.startswith("Que,"):
            preamble_lines.append(t)

    finalize_current()

    if is_regional and preamble_lines:
        articles.insert(
            0,
            {
                "num": "PREAMBULO",
                "header": "Considerandos (base legal citada)",
                "status": "inForce",
                "text": "\n".join(preamble_lines),
                "subs": [],
            },
        )

    # Decode HTML entities in official title/sumilla cleanly
    sumilla_clean = html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", raw_data.get("sumilla") or ""))).strip()

    in_force_count = sum(1 for a in articles if a["status"] == "inForce")
    repealed_count = sum(1 for a in articles if a["status"] == "repealed")

    return {
        "id": norm_meta["id"],
        "spij_id": norm_meta["spij_id"],
        "kind": norm_meta["kind"],
        "number": norm_meta["number"],
        "short_name": norm_meta["short_name"],
        "official_sumilla": sumilla_clean,
        "fecha_publicacion": raw_data.get("fechaPublicacion"),
        "status": norm_meta["status"],
        "repealed_by": norm_meta.get("repealed_by"),
        "parent_law": norm_meta.get("parent_law"),
        "aliases": norm_meta.get("aliases", []),
        "stats": {
            "total_blocks": len(blocks),
            "body_start_block": body_start_idx,
            "editorial_notes_stripped": editorial_notes_count,
            "superseded_italic_blocks_stripped": italic_skipped_count,
            "articles_total": len(articles),
            "articles_in_force": in_force_count,
            "articles_repealed": repealed_count,
            "complementary_lines": len(comp_lines),
        },
        "articles": articles,
        "complementary_dispositions": comp_lines,
    }


def main() -> int:
    PARSED_DIR.mkdir(parents=True, exist_ok=True)
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    for norm in catalog["norms"]:
        raw_path = RAW_DIR / f"{norm['id']}_{norm['spij_id']}.json"
        raw_data = json.loads(raw_path.read_text(encoding="utf-8", errors="replace"), strict=False)
        parsed = parse_norm_html(norm, raw_data)
        out_path = PARSED_DIR / f"{norm['id']}.json"
        out_path.write_text(json.dumps(parsed, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        st = parsed["stats"]
        print(
            f"{norm['id']:16s} status={norm['status']:8s} arts={st['articles_total']:4d} "
            f"(live={st['articles_in_force']:4d}, rep={st['articles_repealed']:3d}) "
            f"body_blk={st['body_start_block']:3d} it_strip={st['superseded_italic_blocks_stripped']:4d} "
            f"notes={st['editorial_notes_stripped']:4d}"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
