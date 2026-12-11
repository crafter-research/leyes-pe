#!/usr/bin/env python3
"""Build the public static site for leyes-pe.crafter.ing from the audited data.

Inputs: catalog/pilot.json, data/{summary,findings,finding_theorems,deep_read,congreso_ci,
axioms,mutation,manifest,lean_index,refs}.json, data/parsed/*.json, lean/lean-toolchain,
lean/PeLaw/Logic.lean and, when present, data/raw/*.json (used to detect segmentation gaps).

Outputs: web/data.json, web/mapa.json (the plano: 85 laws, 10,980 articles, published findings,
broken references and case pins), web/mapa-refs.json (every live reference as
[srcLaw, srcArt, dstLaw, dstArt, kind] indices), the generated blocks inside web/index.html and
web/mapa.html (between <!-- build:NAME --> markers), every data-k number in both pages and the
cache-busting stamps for styles.css, app.js, theme.js, mapa.css, mapa.js and the JSON files.

    python3 py/build_web.py           build web/
    python3 py/build_web.py --check   exit 1 if web/ drifted from data/
"""

from __future__ import annotations

import argparse
import hashlib
import html
import json
import re
import sys
from collections import Counter
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
PARSED = DATA / "parsed"
RAW = DATA / "raw"
WEB = ROOT / "web"
INDEX = WEB / "index.html"
NOT_FOUND = WEB / "404.html"
OUT = WEB / "data.json"

SITE = "https://leyes-pe.crafter.ing"
SPIJ = "https://spij.minjus.gob.pe/spij-ext-web/#/detallenorma/{}"
SPLEY = "https://wb2server.congreso.gob.pe/spley-portal/#/expediente/{}/{}"
LIMA = timezone(timedelta(hours=-5))
MESES = (
    "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
)

TYPES = {
    "contradiccion": "Contradicción lógica",
    "remision": "Remisión errónea",
    "inexistente": "Artículo inexistente",
    "derogada": "Norma o artículo derogado",
    "entidad": "Entidad reemplazada",
    "numeracion": "Numeración y redacción",
}
TYPE_OF_KIND = {
    "missingArt": "inexistente",
    "repealedArt": "derogada",
    "repealedLaw": "derogada",
    "staleAgency": "entidad",
    "duplicateArt": "numeracion",
    "skippedArt": "numeracion",
    "unbalancedDelims": "numeracion",
    "conflict": "contradiccion",
    "circular_definition": "contradiccion",
    "uncovered_case": "contradiccion",
    "mismatch": "remision",
    "stale_ref": "entidad",
    "ambiguous_term": "numeracion",
}
STATUS = {
    "verificado": "Caso verificado",
    "lectura": "Lectura jurídica verificada",
    "certificado": "Certificado automático",
    "retenido": "Señal retenida",
}
STATUS_ORDER = list(STATUS)

RAMAS = {
    "constitucional": "Constitucional",
    "civil": "Civil, familia y procesal civil",
    "penal": "Penal y ejecución penal",
    "administrativo": "Administrativo y control",
    "contratacion": "Contratación pública",
    "tributario": "Tributario",
    "laboral": "Laboral y servicio civil",
    "empresarial": "Societario, financiero y concursal",
    "consumidor": "Consumidor y competencia",
    "electoral": "Electoral y organismos autónomos",
    "descentralizacion": "Gobiernos regionales y locales",
    "ambiental": "Ambiental y recursos naturales",
    "finanzas": "Presupuesto y finanzas públicas",
    "digital": "Datos, gobierno digital e IA",
    "social": "Salud, educación y seguridad",
}
RAMA_OF = {
    "CON-1993": "constitucional", "LEY-31307": "constitucional", "LEY-28301": "constitucional",
    "DL-295": "civil", "RM-010-93-JUS": "civil", "LEY-27337": "civil", "DL-1049": "civil", "DL-1071": "civil",
    "DL-635": "penal", "DL-957": "penal", "DL-654": "penal",
    "DS-006-2026-JUS": "administrativo", "DS-004-2019-JUS": "administrativo", "DS-021-2019-JUS": "administrativo",
    "LEY-29158": "administrativo", "LEY-27658": "administrativo", "LEY-27815": "administrativo",
    "LEY-27785": "administrativo",
    "LEY-32069": "contratacion", "DS-009-2025-EF": "contratacion", "LEY-30225": "contratacion",
    "DS-082-2019-EF": "contratacion",
    "DS-133-2013-EF": "tributario", "DS-156-2004-EF": "tributario", "DS-179-2004-EF": "tributario",
    "DS-055-99-EF": "tributario",
    "DS-003-97-TR": "laboral", "LEY-29783": "laboral", "LEY-30057": "laboral",
    "LEY-26887": "empresarial", "LEY-27287": "empresarial", "LEY-27809": "empresarial", "LEY-26702": "empresarial",
    "LEY-29571": "consumidor", "DL-1034": "consumidor",
    "LEY-26859": "electoral", "LEY-28094": "electoral", "LEY-26486": "electoral", "LEY-26487": "electoral",
    "LEY-26497": "electoral", "LEY-30916": "electoral", "LEY-26520": "electoral",
    "LEY-27972": "descentralizacion", "LEY-27867": "descentralizacion",
    "LEY-28611": "ambiental", "LEY-26821": "ambiental", "LEY-29338": "ambiental", "LEY-27446": "ambiental",
    "LEY-26221": "ambiental",
    "DL-1440": "finanzas", "DL-1436": "finanzas", "DL-1252": "finanzas",
    "LEY-29733": "digital", "DS-016-2024-JUS": "digital", "DL-1412": "digital", "LEY-31814": "digital",
    "DS-115-2025-PCM": "digital",
    "LEY-26842": "social", "LEY-30220": "social", "LEY-27933": "social",
}
KIND_CITE = {
    "LEY": ("Ley", "la", "Ley"),
    "LEY ORGANICA": ("Ley", "la", "Ley"),
    "DECRETO LEGISLATIVO": ("Decreto Legislativo", "el", "D.L."),
    "DECRETO SUPREMO": ("Decreto Supremo", "el", "D.S."),
    "RESOLUCION MINISTERIAL": ("Resolución Ministerial", "la", "R.M."),
}

PARTIAL_DOCS = {"DL-635"}
HOLD_TITLES = {
    "cobertura": "Documento SPIJ parcial",
    "extraccion": "Omisión del segmentador",
    "externa": "Remisión a otra norma",
    "literal": "Marcador de literal",
    "advertida": "Derogación advertida en el propio texto",
    "decreto": "Articulado del decreto aprobatorio",
}
HOLD_REASONS = {
    "cobertura": (
        "El documento SPIJ {spij} contiene solo una parte del Código Penal: su numeración se interrumpe y "
        "mezcla artículos de normas modificatorias. Que un artículo no figure en ese documento no prueba que no exista."
    ),
    "extraccion": (
        "El texto oficial del SPIJ sí contiene el art. {n}; el segmentador automático no lo separó. "
        "Es una señal de extracción, no un defecto de la norma."
    ),
    "literal": (
        "El signo corresponde a un marcador de literal (por ejemplo “l)”), propio de la técnica legislativa; "
        "no es un paréntesis desbalanceado."
    ),
    "advertida": "El propio texto advierte que el artículo citado fue derogado; no es una remisión vigente.",
    "decreto": (
        "Las designaciones repetidas corresponden a los artículos del decreto supremo que aprueba el TUO, "
        "publicados junto con su articulado."
    ),
}
EXTERNAL_REFS = {
    "F_4346ac256f": "artículo 108-B",
    "F_da0164858d": "artículo 108-B",
    "F_2776b8be83": "artículo 108-B",
    "F_8b0b1944b2": "Ley General de Sociedades",
}
EXTERNAL_REASONS = {
    "artículo 108-B": (
        "La remisión al “delito previsto en el artículo 108-B” alude al tipo penal del Código Penal, "
        "no a un artículo del Código Procesal Penal."
    ),
    "Ley General de Sociedades": (
        "El texto remite al art. 216 de la Ley General de Sociedades, no a un artículo del TUO de la Ley "
        "del Impuesto a la Renta."
    ),
}
MUTATION_LABELS = {
    "neg_ref_to_repealed_claimed_live": "Presentar como vigente una remisión a un artículo derogado",
    "neg_missing_art_actually_exists": "Presentar como inexistente un artículo que sí existe",
    "neg_forged_quote_split": "Adulterar la cita literal que respalda un hallazgo",
    "neg_balanced_parens_claimed_unbalanced": "Presentar como desbalanceados unos paréntesis equilibrados",
}
ESTADOS = {
    "EN COMISIÓN": "En comisión",
    "PRESENTADO": "Presentado",
    "EN AGENDA DEL PLENO DEL CONGRESO DE LA REPÚBLICA": "En agenda del Pleno",
}

MAPA_OUT = WEB / "mapa.json"
MAPA_REFS = WEB / "mapa-refs.json"
MAPA_HTML = WEB / "mapa.html"
SITEMAP_OUT = WEB / "sitemap.xml"
LLMS_OUT = WEB / "llms.txt"
LLMS_FULL_OUT = WEB / "llms-full.txt"
REPO_URL = "https://github.com/crafter-research/leyes-pe"
MAPA_PINNED = {"laws": 85, "articles": 10980, "inForce": 10343, "repealed": 637, "refsLive": 2802, "published": 97}
RAMA_SHORT = {
    "constitucional": "Constitucional",
    "civil": "Civil",
    "penal": "Penal",
    "administrativo": "Administrativo",
    "contratacion": "Contratación",
    "tributario": "Tributario",
    "laboral": "Laboral",
    "empresarial": "Societario",
    "consumidor": "Consumo",
    "electoral": "Electoral",
    "descentralizacion": "Regional y local",
    "ambiental": "Ambiental",
    "finanzas": "Finanzas",
    "digital": "Datos e IA",
    "social": "Social",
}
LAW_LBL = {
    "CON-1993": "Constitución",
    "DL-295": "Código Civil",
    "RM-010-93-JUS": "CPC",
    "DL-635": "Código Penal",
    "DL-957": "NCPP",
    "DL-654": "C. Ejecución Penal",
    "DS-133-2013-EF": "Código Tributario",
    "LEY-31307": "C. Proc. Constitucional",
    "LEY-29571": "C. Consumidor",
    "LEY-27337": "C. Niños y Adolescentes",
    "LEY-32069": "Ley 32069",
    "DS-009-2025-EF": "Reglamento 32069",
    "LEY-30225": "Ley 30225",
    "DS-082-2019-EF": "TUO 30225",
    "DS-006-2026-JUS": "TUO LPAG 2026",
    "DS-004-2019-JUS": "TUO LPAG 2019",
    "LEY-26859": "Ley de Elecciones",
    "LEY-26887": "Ley de Sociedades",
    "LEY-26702": "Ley SBS",
    "LEY-27287": "Títulos Valores",
    "LEY-31814": "Ley de IA",
}
LAW_MAJOR = ["CON-1993", "DL-295", "RM-010-93-JUS", "DL-635", "DL-957", "LEY-32069", "DS-006-2026-JUS"]
REF_KINDS = ["internal", "external_in_catalog", "relative_anterior", "relative_precedente", "relative_siguiente"]
BROKEN_KINDS = ("missingArt", "repealedArt", "repealedLaw")
CASE_PINS = {
    "01": ("mark", "DR_32069_89_UNSAT"),
    "02": ("ghost", "F_0af0932979"),
    "03": ("mark", "F_6fe3ed81eb"),
    "04": ("ghost", "F_5a367821fa"),
    "05": ("mark", "DR_32069_100_2_REF"),
    "06": ("mark", "DR_31814_3_CIRCULAR"),
}
GHOST_NOTE = {"04": "Const. 1979"}


def load(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def ws(s: str | None) -> str:
    return re.sub(r"\s+", " ", s or "").strip()


def esc(s) -> str:
    return html.escape(str(s), quote=True)


def fix_no(s: str) -> str:
    return re.sub(r"\bN\s*[º°]\s*", "N.° ", s)


def fecha_larga(iso: str) -> str:
    d = datetime.fromisoformat(iso[:10])
    return f"{d.day} de {MESES[d.month - 1]} de {d.year}"


def fecha_corta(iso: str) -> str:
    d = datetime.fromisoformat(iso[:10])
    return f"{d.day:02d}/{d.month:02d}/{d.year}"


def miles(n: int) -> str:
    return f"{n:,}"


def lead_int(num: str | None) -> int | None:
    m = re.match(r"(\d+)", num or "")
    return int(m.group(1)) if m else None


def art_label(num: str, long: bool = False) -> str:
    word = "artículo" if long else "art."
    if num.startswith("TP-"):
        return f"{word} {num[3:]} del Título Preliminar"
    if num.upper() == "UNICO":
        return "artículo único"
    return f"{word} {num}"


def ends_closed(s: str) -> bool:
    return bool(s) and s[-1] in ".;:)”\""


def display_quote(q: str, cut_start: bool) -> str:
    q = ws(q)
    if not q:
        return ""
    head = "…" if cut_start or q[0].islower() else ""
    tail = "" if ends_closed(q) else "…"
    return f"{head}{q}{tail}"


def joiner(items: list[str]) -> str:
    if len(items) <= 1:
        return "".join(items)
    return ", ".join(items[:-1]) + " y " + items[-1]


def region_name(raw: str) -> str:
    small = {"de", "del", "la", "las", "los", "y"}
    words = raw.lower().split()
    s = " ".join(w if i and w in small else w.capitalize() for i, w in enumerate(words))
    return s.replace("de la Libertad", "de La Libertad")


class Law:
    def __init__(self, cat: dict, man: dict, parsed: dict):
        self.id = cat["id"]
        self.spij = cat["spij_id"]
        self.kind = cat["kind"]
        self.number = cat["number"]
        self.status = cat["status"]
        self.repealed_by = cat.get("repealed_by")
        self.tier = cat["tier"]
        self.aliases = cat.get("aliases", [])
        self.fecha = parsed.get("fecha_publicacion") or man.get("fechaPublicacion") or ""
        self.sha256 = man["sha256"]
        self.articles = parsed["articles"]
        ints = [n for n in (lead_int(a["num"]) for a in self.articles) if n is not None]
        self.last_num = max(ints) if ints else None
        if self.kind == "CONSTITUCION":
            self.cite = "Constitución Política del Perú de 1993"
            self.title = self.cite
            self.short = self.cite
            self.gender = "la"
            self.abbr = "Constitución de 1993"
        elif self.kind == "ORDENANZA":
            region = region_name(cat.get("region") or "")
            self.cite = f"Ordenanza Regional {fix_no(self.number)}"
            self.title = region
            self.short = f"{self.cite} ({region})"
            self.gender = "la"
            self.abbr = self.cite
        else:
            word, gender, abbr = KIND_CITE[self.kind]
            self.cite = f"{word} N.° {self.number}"
            self.gender = gender
            self.abbr = f"{abbr} N.° {self.number}"
            self.short = fix_no(cat["short_name"])
            self.title = re.sub(r"\s*\([^()]*\)\s*$", "", self.short)
        self.rama = "descentralizacion" if self.tier == "regional" else RAMA_OF[self.id]
        self.url = SPIJ.format(self.spij)

    def art(self, num: str) -> list[dict]:
        return [a for a in self.articles if a["num"] == num]

    def header_title(self, num: str) -> str:
        arts = self.art(num)
        if not arts:
            raise SystemExit(f"{self.id}: art. {num} not found")
        return re.sub(r"^Art[íi]culo\s+\S+?\s*[.\-]+\s*", "", arts[0]["header"]).strip()

    def find_header(self, title: str) -> str:
        for a in self.articles:
            if re.match(rf"^Art[íi]culo\s+\S+?\s*[.\-]+\s*{re.escape(title)}\s*$", a["header"]):
                return a["num"]
        raise SystemExit(f"{self.id}: no article titled {title!r}")


def art_heading(law: Law | None, num: str | None) -> tuple[str, str]:
    if not law or not num:
        return "", ""
    arts = law.art(num)
    if not arts:
        return "", ""
    raw = arts[0]["header"]
    body = re.sub(r"^Art[íi]culo\s+\S+?\s*[.\-]+\s*", "", raw).strip()
    if body.startswith("Art") or body == raw:
        return "", ""
    display = re.sub(r"[\s.:\-]+$", "", body)
    if len(raw) >= 160 or len(display) > 90 or not display:
        return "", body
    return display, body


def de(law: Law) -> str:
    t = law.title
    if law.kind == "CONSTITUCION":
        return "de la Constitución Política de 1993"
    if re.match(r"(Código|Nuevo Código|TUO|Reglamento)\b", t):
        return f"del {law.short}"
    if re.match(r"Ley\b", t):
        return f"de la {law.short}"
    if law.kind == "ORDENANZA":
        return f"de la {law.short}"
    return f"{'del' if law.gender == 'el' else 'de la'} {law.cite} ({t})"


def named(law: Law) -> str:
    if law.title == law.cite:
        return f"{law.gender} {law.cite}"
    return f"{law.gender} {law.cite} ({law.title})"


def derogad(law: Law) -> str:
    return "derogada" if law.gender == "la" else "derogado"


def link(law: Law) -> dict:
    return {"law": law.id, "label": law.cite, "spij": law.spij, "url": law.url}


def norm_text(s: str) -> str:
    return ws(s).replace("“", '"').replace("”", '"')


def has_quote(law: Law, num: str, text: str) -> bool:
    needle = norm_text(text)
    return any(needle in norm_text(a["text"]) for a in law.art(num))


def require_quote(law: Law, num: str, text: str) -> None:
    if not has_quote(law, num, text):
        raise SystemExit(f"quote not found verbatim in {law.id} art. {num}: {text[:80]!r}")


def derogation_note(law: Law, num: str) -> str | None:
    for a in law.art(num):
        m = re.search(
            r"(Art[íi]culo derogado por .+?publicad[oa] el \d{1,2} (?:de )?[a-záéíóú]+(?: de)? \d{4})",
            ws(a["text"]),
        )
        if m:
            return m.group(1) + "."
    return None


_RAW_CACHE: dict[str, str | None] = {}


def raw_text(law_id: str) -> str | None:
    if law_id in _RAW_CACHE:
        return _RAW_CACHE[law_id]
    paths = sorted(RAW.glob(f"{law_id}_*.json"))
    if not paths:
        _RAW_CACHE[law_id] = None
        return None
    parts: list[str] = []

    def walk(o):
        if isinstance(o, str):
            parts.append(o)
        elif isinstance(o, dict):
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)

    walk(load(paths[0]))
    s = html.unescape(re.sub(r"<[^>]+>", " ", " ".join(parts)))
    _RAW_CACHE[law_id] = re.sub(r"\s+", " ", s)
    return _RAW_CACHE[law_id]


def raw_has_article(law_id: str, num: str, cache: dict, key: str) -> bool:
    text = raw_text(law_id)
    if text is None:
        if key not in cache:
            raise SystemExit(f"data/raw/{law_id}_*.json missing and no previous check cached for {key}")
        return cache[key]
    pat = rf"Art[íi]culo\s+{re.escape(num)}(?:\s*[°º])?\s*(?:\.\s*-|-\s|–|\.\s+[A-ZÁÉÍÓÚÑ])"
    cache[key] = bool(re.search(pat, text))
    return cache[key]


def compute_holds(findings: list[dict], laws: dict[str, Law], cache: dict) -> dict[str, dict]:
    holds: dict[str, dict] = {}
    for f in findings:
        fid, k = f["id"], f["kind"]
        src = laws[f["src_law"]]
        rule, reason = None, None
        if fid in EXTERNAL_REFS:
            token = EXTERNAL_REFS[fid]
            if token not in f["art_text"]:
                raise SystemExit(f"{fid}: external-reference guard {token!r} no longer in art_text; re-review")
            rule, reason = "externa", EXTERNAL_REASONS[token]
        elif (k in ("duplicateArt", "skippedArt") and src.id in PARTIAL_DOCS) or (
            k == "missingArt" and f["dst_law"] in PARTIAL_DOCS
        ):
            doc = laws[f["dst_law"] if k == "missingArt" else f["src_law"]]
            rule, reason = "cobertura", HOLD_REASONS["cobertura"].format(spij=doc.spij)
        elif k == "skippedArt" and raw_has_article(src.id, f["missing_num"], cache, fid):
            rule, reason = "extraccion", HOLD_REASONS["extraccion"].format(n=f["missing_num"])
        elif k == "missingArt" and raw_has_article(f["dst_law"], f["dst_art"], cache, fid):
            rule, reason = "extraccion", HOLD_REASONS["extraccion"].format(n=f["dst_art"])
        elif k == "unbalancedDelims" and re.match(r"^\s*[A-Za-z]\s?\)\s", f["quote"]):
            rule, reason = "literal", HOLD_REASONS["literal"]
        elif k == "repealedArt" and re.search(
            rf"art[íi]culo\s+{re.escape(f['dst_art'])}\b.{{0,160}}?fue derogad", f["art_text"], re.I | re.S
        ):
            rule, reason = "advertida", HOLD_REASONS["advertida"]
        elif k == "duplicateArt" and src.kind == "DECRETO SUPREMO" and src.short.startswith("TUO"):
            nums = [a["num"] for a in src.articles]
            if f["src_art"] in nums and nums.index(f["src_art"]) < 4:
                rule, reason = "decreto", HOLD_REASONS["decreto"]
        if rule:
            holds[fid] = {"rule": rule, "title": HOLD_TITLES[rule], "reason": reason}
    return holds


def describe(f: dict, laws: dict[str, Law]) -> tuple[str, str, str | None]:
    src = laws[f["src_law"]]
    dst = laws.get(f["dst_law"]) or src
    same = dst.id == src.id
    sa = art_label(f["src_art"])
    da = art_label(f.get("dst_art") or "")
    dref = "de la misma norma" if same else de(dst)
    k = f["kind"]
    note = None
    if k == "missingArt":
        n = lead_int(f["dst_art"])
        tail = ""
        if n and dst.last_num and n > dst.last_num and dst.id not in PARTIAL_DOCS:
            tail = f", cuyo articulado termina en el art. {dst.last_num}"
        title = f"Remite al {da} {dref}, que no existe"
        summary = f"El {sa} {de(src)} remite al {da} {dref}. Ese artículo no figura en el texto consolidado vigente del SPIJ{tail}."
    elif k == "repealedArt":
        title = f"Remite al {da} {dref}, derogado"
        summary = f"El {sa} {de(src)} remite al {da} {dref}, que el SPIJ registra como derogado."
        note = derogation_note(dst, f["dst_art"])
    elif k == "repealedLaw":
        rep = laws.get(dst.repealed_by or "")
        title = f"Cita {named(dst)}, {derogad(dst)}"
        by = f" por {rep.gender} {rep.cite}" if rep else ""
        summary = f"El {sa} {de(src)} sigue citando {named(dst)}, {derogad(dst)}{by}."
    elif k == "staleAgency":
        m = re.search(r"\bof [A-Z][A-Za-z0-9\-]*\.\s*(.+)$", f["reason"])
        tail = (" " + m.group(1).strip().rstrip(".") + ".") if m else ""
        title = f"Mención a una entidad reemplazada: {f['agency']}"
        summary = f"El {sa} {de(src)} conserva la denominación “{f['agency']}”.{tail}"
    elif k == "duplicateArt":
        times = int(re.search(r"appears (\d+) times", f["quote"]).group(1))
        title = f"El {sa} aparece {times} veces"
        summary = (
            f"La designación “Artículo {f['src_art']}” se repite {times} veces en el texto consolidado "
            f"{de(src)}, lo que impide citarlo sin ambigüedad."
        )
    elif k == "skippedArt":
        title = f"Falta el art. {f['missing_num']} en la numeración"
        summary = (
            f"El texto consolidado {de(src)} pasa del art. {f['prev_num']} al art. {f['next_num']} "
            f"sin que figure el art. {f['missing_num']}."
        )
    elif k == "unbalancedDelims":
        title = f"Paréntesis desbalanceados en el {sa}"
        summary = f"El {sa} {de(src)} contiene paréntesis sin pareja en el texto consolidado."
    else:
        raise SystemExit(f"unknown finding kind {k}")
    return title, summary, note


def cite_block(law: Law, art_text: str, quote: str, observation: str, anchor: str, label: str, snap: str,
               extra: str | None = None) -> str:
    head = f"{law.cite}, {art_text}." if law.title == law.cite else f"{law.cite}, {law.title}, {art_text}."
    lines = [head, f"Texto consolidado del SPIJ (MINJUSDH), ID {law.spij}, snapshot del {snap}."]
    if quote:
        lines.append(f"Cita: “{quote}”")
    lines.append(f"Observación: {observation.rstrip('.')}.")
    if extra:
        lines.append(extra)
    lines.append(f"Fuente oficial: {law.url}")
    lines.append(f"{label}: {SITE}/#{anchor}")
    return "\n".join(lines)


def auto_entry(f: dict, laws: dict[str, Law], theorems: dict, holds: dict, case_of: dict, snap: str) -> dict:
    src = laws[f["src_law"]]
    dst = laws.get(f["dst_law"]) or src
    title, summary, note = describe(f, laws)
    synthetic = f["kind"] in ("duplicateArt", "skippedArt")
    quote = "" if synthetic else display_quote(f["quote"], f.get("quote_pos", 0) > 0)
    hold = holds.get(f["id"])
    case = case_of.get(f["id"])
    status = "verificado" if case else ("retenido" if hold else "certificado")
    links = [link(src)] + ([link(dst)] if dst.id != src.id else [])
    extra = f"Estado: señal retenida ({hold['title'].lower()})." if hold else None
    heading, heading_full = art_heading(src, f["src_art"])
    _dh, dst_heading = art_heading(dst, f.get("dst_art")) if dst.id != src.id or f.get("dst_art") != f["src_art"] else ("", "")
    return {
        "id": f["id"],
        "origin": "auto",
        "status": status,
        "case": case,
        "type": TYPE_OF_KIND[f["kind"]],
        "kind": f["kind"],
        "rama": src.rama,
        "law": src.id,
        "art": f["src_art"],
        "artLabel": art_label(f["src_art"]),
        "artHeading": heading,
        "searchExtra": " ".join(x for x in (heading_full, dst_heading) if x),
        "dst": dst.id if dst.id != src.id else None,
        "dstArt": f.get("dst_art") or None,
        "agency": f.get("agency"),
        "title": title,
        "summary": summary,
        "impact": None,
        "quote": quote,
        "note": note,
        "hold": hold,
        "links": links,
        "theorems": list(theorems.get(f["id"], [])),
        "provenance": "Verificación estructural automática con prueba formal en Lean 4 (decide +kernel) sobre el snapshot del SPIJ.",
        "cite": cite_block(src, art_label(f["src_art"], True), quote, title, f"h-{f['id']}",
                           f"leyes-pe, hallazgo {f['id']}", snap, extra),
    }


def agreement_es(raw: str) -> str:
    parts = []
    if raw.startswith("2/2"):
        parts.append("señalado de forma independiente por dos familias de modelos")
    elif raw.startswith("1/2"):
        parts.append("señalado por una de dos familias de modelos")
    if "verificado en texto SPIJ" in raw:
        parts.append("cita verificada literalmente en el texto del SPIJ")
    if "teorema Lean" in raw:
        parts.append("conclusión aritmética probada en Lean 4")
    if not parts:
        return raw
    if "verificado en texto SPIJ" not in raw:
        parts.append("cita verificada literalmente en el texto del SPIJ")
    return joiner(parts)


def deep_entry(d: dict, laws: dict[str, Law], case_of: dict, snap: str) -> dict:
    law = laws[d["src_law"]]
    if not has_quote(law, d["src_art"], d["quote"]):
        print(f"warning: deep-read quote for {d['id']} not found verbatim in {law.id} art. {d['src_art']}", file=sys.stderr)
    thms: list[str] = []
    if d.get("lean_theorem"):
        parts = [p.strip() for p in d["lean_theorem"].split("/")]
        ns = parts[0].rsplit(".", 1)[0] if "." in parts[0] else ""
        thms = [p if "." in p or not ns else f"{ns}.{p}" for p in parts]
    case = case_of.get(d["id"])
    quote = display_quote(d["quote"], False)
    heading, heading_full = art_heading(law, d["src_art"])
    return {
        "id": d["id"],
        "origin": "lectura",
        "status": "verificado" if case else "lectura",
        "case": case,
        "type": TYPE_OF_KIND[d["kind"]],
        "kind": d["kind"],
        "rama": law.rama,
        "law": law.id,
        "art": d["src_art"],
        "artLabel": art_label(d["src_art"]),
        "artHeading": heading,
        "searchExtra": heading_full,
        "dst": None,
        "dstArt": None,
        "agency": None,
        "title": d["title"],
        "summary": d["explanation"],
        "impact": d.get("legal_impact"),
        "quote": quote,
        "note": None,
        "hold": None,
        "links": [link(law)],
        "theorems": thms,
        "provenance": f"Lectura jurídica asistida por modelos de lenguaje: {agreement_es(d['agreement'])}.",
        "cite": cite_block(law, art_label(d["src_art"], True), quote, d["title"], f"h-{d['id']}",
                           f"leyes-pe, hallazgo {d['id']}", snap),
    }


def facts(laws: dict[str, Law], findings: list[dict]) -> dict:
    new, old = laws["DS-006-2026-JUS"], laws["DS-004-2019-JUS"]
    presc_new = new.find_header("Prescripción")
    presc_old = old.find_header("Prescripción")
    note580 = derogation_note(laws["DL-295"], "580")
    if not note580 or "1384" not in note580 or "2018" not in note580:
        raise SystemExit("DL-295 art. 580 derogation note changed; re-review case 03")
    stale = [f for f in findings if f["kind"] == "repealedLaw" and f["dst_law"] == "DS-004-2019-JUS"]
    by_law: dict[str, list[str]] = {}
    for f in stale:
        by_law.setdefault(f["src_law"], []).append(f["src_art"])
    groups = []
    for lid, arts in sorted(by_law.items(), key=lambda kv: (-len(kv[1]), kv[0])):
        arts = sorted(set(arts), key=lambda a: (lead_int(a) or 0, a))
        word = "arts." if len(arts) > 1 else "art."
        groups.append(f"{word} {joiner(arts)} {'de la' if laws[lid].gender == 'la' else 'del'} {laws[lid].abbr}")
    return {
        "lpag_new_date": fecha_larga(new.fecha),
        "lpag_new_last": str(new.last_num),
        "lpag_presc_new": presc_new,
        "lpag_presc_old": presc_old,
        "lpag_presc_old_title": old.header_title(presc_old),
        "lpag_presc_new_title": new.header_title(presc_new),
        "lpag_stale_n": str(len(stale)),
        "lpag_stale_list": joiner(groups),
        "con_last": str(laws["CON-1993"].last_num),
        "cc_580_note": note580,
        "stale_ids": [f["id"] for f in stale],
    }


def case_specs(F: dict, deep: dict, laws: dict[str, Law]) -> list[dict]:
    dr = deep
    return [
        {
            "n": "01",
            "rama": "Contratación pública",
            "type": "contradiccion",
            "norma": "Ley N.° 32069 · Art. 89, numerales 89.2 y 89.3",
            "sumario": "Multas imposibles entre 8 y 10 UIT (12.5 UIT en MYPE)",
            "title": "Multas imposibles para contratos de más de 8 y menos de 10 UIT (12.5 UIT si el proveedor es MYPE)",
            "quotes": [
                ("LEY-32069", "89", "Ley N.° 32069, art. 89.2",
                 "La multa no es menor de 3 % ni mayor del 10 % del monto de la oferta económica o del contrato. En ningún caso puede ser inferior a una UIT."),
                ("LEY-32069", "89", "Ley N.° 32069, art. 89.3",
                 "En el caso de las micro y pequeñas empresas, la multa no puede ser mayor al 8 % de la oferta económica o del contrato."),
            ],
            "checks": [
                ("LEY-32069", "89", "el Tribunal de Contrataciones Públicas puede imponer una multa por debajo de los montos indicados"),
                ("LEY-32069", "34", "cuyos montos sean iguales o inferiores a ocho Unidades Impositivas Tributarias (UIT)"),
            ],
            "problem": (
                "El numeral 89.2 fija dos límites que en ese tramo no pueden cumplirse a la vez: la multa no puede superar "
                "el 10 % del contrato, pero tampoco puede ser inferior a una UIT. En un contrato de 9 UIT el tope es 0.9 UIT "
                "y el piso, 1 UIT. Para las MYPE, el tope del 8 % del numeral 89.3 extiende el tramo imposible hasta 12.5 UIT. "
                "La excepción del numeral 89.4 solo alcanza a los contratos menores, es decir, a los de hasta 8 UIT (art. 34.1)."
            ),
            "impact": dr["DR_32069_89_UNSAT"]["legal_impact"],
            "observation": (
                "Para contratos de más de 8 y menos de 10 UIT (12.5 UIT en MYPE) ninguna multa cumple a la vez el tope "
                "porcentual del art. 89 y el piso de una UIT"
            ),
            "cite_law": "LEY-32069",
            "cite_art": "artículo 89, numerales 89.2 y 89.3",
            "links": ["LEY-32069"],
            "entries": ["DR_32069_89_UNSAT"],
            "query": "32069",
            "theorems": [
                ("PeLaw.Logic.ley32069_art89_2_unsat_range",
                 "Para todo contrato c con 8 < c < 10 UIT, no existe multa m tal que m ≥ 1 UIT y m ≤ 10 % de c."),
                ("PeLaw.Logic.ley32069_art89_3_mype_unsat_range",
                 "Para todo contrato MYPE c con 8 < c < 12.5 UIT, no existe multa m tal que m ≥ 1 UIT y m ≤ 8 % de c."),
                ("PeLaw.Logic.ley32069_art89_2_unsat_9uit", "Instancia concreta: contrato de 9 UIT, tope de 0.9 UIT."),
                ("PeLaw.Logic.ley32069_art89_3_mype_unsat_10uit", "Instancia concreta: contrato MYPE de 10 UIT, tope de 0.8 UIT."),
            ],
            "evidence": [],
        },
        {
            "n": "02",
            "rama": "Sancionador · Contratación pública",
            "type": "inexistente",
            "norma": "Ley N.° 32069 · Arts. 92, 93 y 100 · D.S. N.° 006-2026-JUS",
            "sumario": f"Prescripción remitida al art. {F['lpag_presc_old']} de un TUO derogado",
            "title": f"La Ley de Contrataciones remite la prescripción al art. {F['lpag_presc_old']} del TUO de la LPAG, que ya no existe",
            "quotes": [
                ("LEY-32069", "93", "Ley N.° 32069, art. 93.1",
                 "Las infracciones establecidas en la presente ley prescriben, para efectos de las sanciones, a los cuatro años de cometida de acuerdo con la clasificación de tipos infractores, en concordancia con lo establecido en el artículo 252 del Texto Único Ordenado de la Ley 27444, Ley del Procedimiento Administrativo General, aprobado mediante Decreto Supremo 004-2019-JUS."),
            ],
            "checks": [
                ("LEY-32069", "100", "en concordancia con lo establecido en el artículo 252 del Texto Único Ordenado de la Ley 27444"),
            ],
            "problem": (
                f"Los numerales 93.1 y 100.3 remiten la prescripción al “artículo {F['lpag_presc_old']}” del TUO de la Ley N.° 27444 "
                f"aprobado por el D.S. N.° 004-2019-JUS. Ese TUO fue derogado por el D.S. N.° 006-2026-JUS, publicado el "
                f"{F['lpag_new_date']}: en el texto vigente la prescripción está en el art. {F['lpag_presc_new']} y el articulado "
                f"termina en el art. {F['lpag_new_last']}. En total, {F['lpag_stale_n']} artículos vigentes siguen nombrando el "
                f"decreto derogado: {F['lpag_stale_list']}."
            ),
            "impact": (
                f"Quien invoque la prescripción ante el Tribunal de Contrataciones Públicas o el OECE debe reconstruir la "
                f"remisión: la prescripción, que el TUO derogado regulaba en el art. {F['lpag_presc_old']}, figura hoy en el "
                f"art. {F['lpag_presc_new']} del TUO vigente."
            ),
            "observation": (
                f"Los arts. 93.1 y 100.3 remiten al art. {F['lpag_presc_old']} del TUO de la Ley N.° 27444 aprobado por el "
                f"D.S. N.° 004-2019-JUS, derogado; en el TUO vigente (D.S. N.° 006-2026-JUS) la prescripción está en el "
                f"art. {F['lpag_presc_new']} y el articulado termina en el art. {F['lpag_new_last']}"
            ),
            "cite_law": "LEY-32069",
            "cite_art": "artículos 93, numeral 93.1, y 100, numeral 100.3",
            "links": ["LEY-32069", "DS-006-2026-JUS", "DS-004-2019-JUS"],
            "entries": ["F_0af0932979", "F_9d9d0b078b"] + [i for i in F["stale_ids"] if i != "F_8c8f33f534"],
            "query": "004-2019-JUS",
            "evidence": [
                ("D.S. N.° 004-2019-JUS · derogado", f"Art. {F['lpag_presc_old']} · {F['lpag_presc_old_title']}", "muted"),
                ("D.S. N.° 006-2026-JUS · vigente", f"Art. {F['lpag_presc_new']} · {F['lpag_presc_new_title']}", "live"),
                (f"Art. {F['lpag_presc_old']} en el TUO vigente", f"No existe: el texto termina en el art. {F['lpag_new_last']}", "alert"),
            ],
        },
        {
            "n": "03",
            "rama": "Civil · Tutela",
            "type": "derogada",
            "norma": "Código Civil (D.L. N.° 295) · Art. 549, inciso 4",
            "sumario": "Tutela: remisión al art. 580, derogado en 2018",
            "title": "El Código Civil sigue remitiendo al art. 580, derogado en 2018",
            "quotes": [
                ("DL-295", "549", "Código Civil, art. 549, inc. 4",
                 "4.- Por cesar la incapacidad del padre o de la madre en el caso del artículo 580."),
            ],
            "checks": [],
            "problem": (
                "El art. 549 enumera las causas por las que se acaba la tutela. Su inciso 4 depende del supuesto regulado "
                "en el art. 580, que el Decreto Legislativo N.° 1384 derogó en 2018. La causal remite hoy a un artículo "
                "sin contenido vigente."
            ),
            "impact": (
                "Quien invoque o cuestione la extinción de la tutela por esta causal no encuentra en el texto vigente el "
                "supuesto al que la norma remite."
            ),
            "observation": "El inciso 4 del art. 549 remite al art. 580, derogado por el Decreto Legislativo N.° 1384 (2018)",
            "cite_law": "DL-295",
            "cite_art": "artículo 549, inciso 4",
            "links": ["DL-295"],
            "entries": ["F_6fe3ed81eb"],
            "query": "Código Civil",
            "evidence": [
                ("Art. 549, inc. 4 · vigente", "Remite al art. 580", "muted"),
                ("Art. 580", "Derogado", "alert"),
                ("Nota del SPIJ", F["cc_580_note"], "muted"),
            ],
        },
        {
            "n": "04",
            "rama": "Penal y penitenciario",
            "type": "inexistente",
            "norma": "Código de Ejecución Penal (D.L. N.° 654) · Arts. I del TP y 114 · Código Penal (D.L. N.° 635)",
            "sumario": "Remisiones a la numeración de la Constitución de 1979",
            "title": "El Código de Ejecución Penal y el Código Penal citan artículos de la Constitución de 1979",
            "quotes": [
                ("DL-654", "114", "Código de Ejecución Penal, art. 114",
                 "Porta armas reglamentarias para el cumplimiento de sus funciones, observándose lo dispuesto por el artículo 285 de la Constitución Política del Perú."),
            ],
            "checks": [
                ("DL-654", "TP-I", "de acuerdo con el artículo 234 de la Constitución Política del Perú"),
                ("DL-635", "1", "En acatamiento del artículo 233 inciso 7) de la Constitución Política"),
            ],
            "problem": (
                "El art. I del Título Preliminar y el art. 114 del Código de Ejecución Penal remiten a los arts. 234 y 285 de "
                f"la “Constitución Política del Perú”. La Constitución vigente de 1993 termina en el art. {F['con_last']}: esas "
                "remisiones responden a la numeración de la Constitución de 1979, vigente cuando se promulgaron ambos códigos. "
                "El texto del Código Penal publicado en el SPIJ también invoca, en su exposición de motivos, el art. 233, inciso 7."
            ),
            "impact": (
                "Las bases constitucionales que se invocan para la ejecución de las penas y para el uso de armas por el "
                "personal de seguridad penitenciaria no tienen correlato literal en la Constitución vigente."
            ),
            "observation": (
                "El Código de Ejecución Penal (art. I del TP y art. 114) y el Código Penal remiten a los arts. 234, 285 y 233 "
                f"de la Constitución; la Constitución de 1993 termina en el art. {F['con_last']}"
            ),
            "cite_law": "DL-654",
            "cite_art": "artículos I del Título Preliminar y 114",
            "links": ["DL-654", "DL-635", "CON-1993"],
            "entries": ["F_6606f9630e", "F_5a367821fa", "F_d2b78c83d6"],
            "query": "Constitución",
            "evidence": [
                ("D.L. N.° 654 · art. I del TP", "Remite al art. 234 de la Constitución", "alert"),
                ("D.L. N.° 654 · art. 114", "Remite al art. 285 de la Constitución", "alert"),
                ("D.L. N.° 635 · exposición de motivos", "Invoca el art. 233, inciso 7", "alert"),
                ("Constitución de 1993", f"Último artículo: {F['con_last']}", "live"),
            ],
        },
        {
            "n": "05",
            "rama": "Contratación pública · Arbitraje",
            "type": "remision",
            "norma": "Ley N.° 32069 · Arts. 100.2, 74.1 y 75.3",
            "sumario": "Sanciones remitidas a una lista de infracciones",
            "title": "Rangos de sanción remitidos al artículo equivocado y un tribunal con nombre derogado",
            "quotes": [
                ("LEY-32069", "100", "Ley N.° 32069, art. 100.2",
                 dr["DR_32069_100_2_REF"]["quote"]),
                ("LEY-32069", "74", "Ley N.° 32069, art. 74.1 a)",
                 dr["DR_32069_74_STALE_TCE"]["quote"]),
            ],
            "checks": [
                ("LEY-32069", "94", "94.2. Constituyen infracciones pasibles de sanción"),
                ("LEY-32069", "95", "b) Multa."),
                ("LEY-32069", "95", "c) Retiro temporal del registro"),
                ("LEY-32069", "12", "c) Tribunal de Contrataciones Públicas"),
                ("LEY-32069", "75", "el Tribunal de Contrataciones del Estado"),
            ],
            "problem": (
                "El numeral 100.2 encarga al reglamento fijar los rangos de las sanciones “establecidas en los literales b) "
                "y c) del párrafo 94.2”. Pero el párrafo 94.2 no enumera sanciones, sino infracciones de las instituciones "
                "arbitrales. Las sanciones con rango (multa y retiro temporal) están en los literales b) y c) del art. 95. "
                "En la misma ley, los arts. 74.1 a) y 75.3 atribuyen la apelación al “Tribunal de Contrataciones del Estado”, "
                "aunque los arts. 12.1 c) y 16 denominan al órgano “Tribunal de Contrataciones Públicas”."
            ),
            "impact": dr["DR_32069_100_2_REF"]["legal_impact"],
            "observation": (
                "El art. 100.2 remite a los literales b) y c) del párrafo 94.2 (infracciones) en lugar del art. 95 "
                "(sanciones); los arts. 74.1 a) y 75.3 nombran al “Tribunal de Contrataciones del Estado”"
            ),
            "cite_law": "LEY-32069",
            "cite_art": "artículos 100, numeral 100.2, 74, numeral 74.1, y 75, numeral 75.3",
            "links": ["LEY-32069"],
            "entries": ["DR_32069_100_2_REF", "DR_32069_74_STALE_TCE"],
            "query": "Tribunal",
            "evidence": [
                ("Art. 94.2", "Enumera infracciones", "muted"),
                ("Art. 95 b) y c)", "Multa · Retiro temporal del registro", "live"),
                ("Arts. 12.1 c) y 16", "Tribunal de Contrataciones Públicas", "live"),
                ("Arts. 74.1 a) y 75.3", "Tribunal de Contrataciones del Estado", "alert"),
            ],
        },
        {
            "n": "06",
            "rama": "Inteligencia artificial",
            "type": "contradiccion",
            "norma": "Ley N.° 31814 · Art. 3 a) y c) · D.S. N.° 115-2025-PCM · Art. 3",
            "sumario": "IA: definición circular y remisión a un TUO derogado",
            "title": "La Ley de Inteligencia Artificial define la IA como tecnología emergente, y las tecnologías emergentes como IA",
            "quotes": [
                ("LEY-31814", "3", "Ley N.° 31814, art. 3 a)",
                 "a) Inteligencia artificial: Tecnología emergente de propósito general que tiene el potencial de mejorar el bienestar de las personas"),
                ("LEY-31814", "3", "Ley N.° 31814, art. 3 c)",
                 "c) Tecnologías emergentes: Tecnologías digitales capaces de generar soluciones innovadoras tales como la robótica, la analítica, la inteligencia artificial"),
            ],
            "checks": [
                ("DS-115-2025-PCM", "3", "aprobado mediante Decreto Supremo Nº 004-2019-JUS, o norma que lo sustituya"),
            ],
            "problem": (
                "El literal a) define la inteligencia artificial como una “tecnología emergente de propósito general” y solo "
                "describe sus efectos potenciales. El literal c) define las tecnologías emergentes enumerando, entre ellas, a "
                "la inteligencia artificial. Ninguna de las dos definiciones aporta un criterio propio. A su vez, el art. 3 del "
                "Reglamento (D.S. N.° 115-2025-PCM) delimita a las entidades públicas por remisión al TUO de la Ley N.° 27444 "
                "aprobado por el D.S. N.° 004-2019-JUS, hoy derogado; la cláusula “o norma que lo sustituya” permite "
                "reconducir esa remisión."
            ),
            "impact": dr["DR_31814_3_CIRCULAR"]["legal_impact"],
            "observation": (
                "El art. 3 de la Ley N.° 31814 define la IA como tecnología emergente (literal a) y las tecnologías "
                "emergentes como un conjunto que incluye la IA (literal c)"
            ),
            "cite_law": "LEY-31814",
            "cite_art": "artículo 3, literales a) y c)",
            "links": ["LEY-31814", "DS-115-2025-PCM"],
            "entries": ["DR_31814_3_CIRCULAR", "F_8c8f33f534"],
            "query": "31814",
            "evidence": [
                ("Art. 3 a)", "IA: “tecnología emergente”", "alert"),
                ("Art. 3 c)", "Tecnologías emergentes: incluyen la IA", "alert"),
                ("Reglamento, art. 3", "Cita el D.S. N.° 004-2019-JUS, derogado", "amber"),
            ],
        },
    ]


def validate_cases(cases: list[dict], laws: dict[str, Law], entry_ids: set[str], logic_src: str) -> None:
    seen: set[str] = set()
    for c in cases:
        for lid, num, _label, text in c["quotes"]:
            require_quote(laws[lid], num, text)
        for lid, num, text in c["checks"]:
            require_quote(laws[lid], num, text)
        for eid in c["entries"]:
            if eid not in entry_ids:
                raise SystemExit(f"case {c['n']}: entry {eid} not found in data")
            if eid in seen:
                raise SystemExit(f"case {c['n']}: entry {eid} assigned to two cases")
            seen.add(eid)
        for name, _stmt in c.get("theorems", []):
            if f"theorem {name.rsplit('.', 1)[1]}" not in logic_src:
                raise SystemExit(f"case {c['n']}: theorem {name} not in lean/PeLaw/Logic.lean")


def bill_view(b: dict, laws: dict[str, Law]) -> dict:
    alerts: dict[tuple, dict] = {}
    forms: list[dict] = []
    for i in b["issues"]:
        k, art = i["kind"], i.get("art", "")
        q = display_quote(i.get("quote", ""), True) if i.get("quote") else ""
        if k in ("repealedLaw", "staleAgency"):
            if k == "repealedLaw":
                law = laws[re.search(r"derogada ([A-Z0-9\-]+)", i["message"]).group(1)]
                rep = laws.get(law.repealed_by or "")
                by = f" por {rep.gender} {rep.cite}" if rep else ""
                text, typ, chip = f"Cita {named(law)}, {derogad(law)}{by}.", "derogada", "Norma derogada"
            else:
                m = re.match(r"Entidad obsoleta '([^']+)' en Art[íi]culo [^.]+\.\s*(.+)$", i["message"])
                text, typ, chip = f"Menciona a {m.group(1)}. {m.group(2).rstrip('.')}.", "entidad", "Entidad reemplazada"
            key = (k, art, text)
            cur = alerts.setdefault(key, {"kind": k, "type": typ, "chip": chip, "art": art, "text": text, "quote": q, "n": 0})
            cur["n"] += 1
            if len(q) > len(cur["quote"]):
                cur["quote"] = q
        elif k == "missingArt":
            target = re.search(r"Art[íi]culo (\S+) inexistente", i["message"]).group(1)
            forms.append({"kind": k, "art": art, "text": f"Remisión por verificar al art. {target}", "quote": q})
        elif k == "duplicateArt":
            times = re.search(r"aparece (\d+) veces", i["message"]).group(1)
            forms.append({"kind": k, "art": art, "text": f"Numeración repetida: art. {art} ({times} veces)", "quote": ""})
        elif k == "unbalancedDelims":
            forms.append({"kind": k, "art": art, "text": f"Paréntesis desbalanceados en el art. {art}", "quote": ""})
        else:
            forms.append({"kind": k, "art": art, "text": ws(i["message"]), "quote": q})
    title = ws(b["titulo"])
    if len(title) >= 199 and not ends_closed(title):
        title += "…"
    method = b.get("extraction_method", "")
    m = re.match(r"vision_ocr_(\d+)p", method)
    method_label = (f"OCR ({m.group(1)} pág.)" if m.group(1) == "1" else f"OCR ({m.group(1)} págs.)") if m else "Texto del PDF"
    return {
        "id": b["proyecto_ley"],
        "url": SPLEY.format(b["per_par_id"], b["pley_num"]),
        "fecha": b["fecha_presentacion"],
        "fechaCorta": fecha_corta(b["fecha_presentacion"]),
        "estado": ESTADOS.get(b["estado"], b["estado"]),
        "titulo": title,
        "articles": b["articles_scanned"],
        "method": method_label,
        "alerts": list(alerts.values()),
        "alertsRaw": sum(a["n"] for a in alerts.values()),
        "forms": forms,
    }


CHIP = {"contradiccion": "alert", "remision": "alert", "inexistente": "alert", "derogada": "alert",
        "entidad": "amber", "numeracion": "neutral"}
SUM_NORMA = {"01": "Ley N.° 32069 · Art. 89", "02": "Ley N.° 32069 · Arts. 93 y 100", "03": "Código Civil · Art. 549",
             "04": "D.L. N.° 654 y D.L. N.° 635", "05": "Ley N.° 32069 · Art. 100.2", "06": "Ley N.° 31814 · Art. 3"}
HOLD_SUMMARY = {
    "cobertura": "El documento del Código Penal en el SPIJ es parcial; no permite afirmar que los artículos citados no existan.",
    "extraccion": "El artículo sí está en el texto oficial del SPIJ; el segmentador automático no lo separó.",
    "externa": "La remisión alude a otra norma (por ejemplo, al Código Penal o a la Ley General de Sociedades) y se asignó a la norma equivocada.",
    "literal": "El paréntesis corresponde a un marcador de literal, como “l)”.",
    "advertida": "El propio texto advierte que el artículo citado fue derogado.",
    "decreto": "Los artículos repetidos son los del decreto supremo que aprueba el TUO.",
}


def ext(url: str, text: str, cls: str = "") -> str:
    c = f' class="{cls}"' if cls else ""
    return f'<a{c} href="{esc(url)}" target="_blank" rel="noopener noreferrer">{text}</a>'


def render_quote(label: str, text: str) -> str:
    return (f'<figure class="quote"><blockquote><p>“{esc(text)}”</p></blockquote>'
            f'<figcaption>{esc(label)}</figcaption></figure>')


def render_case_head(c: dict) -> str:
    return (f'<header class="case-head"><span class="case-n">Caso {c["n"]}</span>'
            f'<span class="case-rama">{esc(c["rama"])}</span>'
            f'<span class="chip chip--{CHIP[c["type"]]}">{esc(TYPES[c["type"]])}</span></header>')


def render_case_foot(c: dict, laws: dict[str, Law]) -> str:
    items = "".join(
        f'<li>{ext(laws[l].url, esc(laws[l].abbr) + " <span>SPIJ " + esc(laws[l].spij) + "</span>")}</li>'
        for l in c["links"]
    )
    return (f'<footer class="case-foot"><ul class="src-links" aria-label="Fuentes oficiales">{items}</ul>'
            f'<div class="case-actions"><button type="button" class="btn-cite" data-cite="{esc(c["cite"])}">'
            f'Copiar cita jurídica</button>'
            f'<a class="btn-text" href="?q={esc(c["query"])}#explorador" data-q="{esc(c["query"])}">Ver en el buscador</a>'
            f'</div></footer>')


def render_body(c: dict) -> str:
    return (f'<div class="case-body"><p><span class="lead-in">El problema.</span> {esc(c["problem"])}</p>'
            f'<p><span class="lead-in">Consecuencia práctica.</span> {esc(c["impact"])}</p></div>')


def render_case01(c: dict, laws: dict[str, Law]) -> str:
    quotes = "".join(render_quote(label, text) for _l, _n, label, text in c["quotes"])
    thms = "".join(f"<li><code>{esc(n)}</code><span>{esc(s)}</span></li>" for n, s in c["theorems"])
    return (render_case_head(c)
            + f'<p class="case-norma">{esc(c["norma"])}</p>'
            + f'<h3 class="case-title case-title--feature" id="caso-01-t">{esc(c["title"])}</h3>'
            + f'<div class="quotes">{quotes}</div>' + render_body(c)
            + f'<details class="proof"><summary>Prueba formal en Lean 4</summary><ul class="thm-list">{thms}</ul>'
            + '<p class="proof-note">Montos expresados en milésimas de UIT; la táctica <code>omega</code> descarta '
              'cualquier multa entera que cumpla ambos límites.</p></details>'
            + render_case_foot(c, laws))


def render_cases(cases: list[dict], laws: dict[str, Law]) -> str:
    out = []
    for i, c in enumerate(cases[1:]):
        quotes = "".join(render_quote(label, text) for _l, _n, label, text in c["quotes"])
        ev = "".join(f'<div class="ev ev--{tone}"><dt>{esc(k)}</dt><dd>{esc(v)}</dd></div>' for k, v, tone in c["evidence"])
        evidence = f'<dl class="evidence">{ev}</dl>' if ev else ""
        lead = (render_case_head(c) + f'<p class="case-norma">{esc(c["norma"])}</p>'
                + f'<h3 class="case-title" id="caso-{c["n"]}-t">{esc(c["title"])}</h3>')
        wide = i == 0 and len(cases[1:]) % 2 == 1
        if wide:
            inner = (f'<div class="wide-a">{lead}{render_body(c)}</div>'
                     f'<div class="wide-b">{quotes}{evidence}</div>')
        else:
            inner = lead + quotes + render_body(c) + evidence
        out.append(
            f'<article class="case{" case--wide" if wide else ""}" id="caso-{c["n"]}" aria-labelledby="caso-{c["n"]}-t">'
            + inner + render_case_foot(c, laws) + "</article>"
        )
    return "\n".join(out)


def render_sumario(cases: list[dict]) -> str:
    rows = "".join(
        f'<li><a href="#caso-{c["n"]}"><span class="s-n">{c["n"]}</span><span class="s-body">'
        f'<span class="s-norma">{esc(SUM_NORMA[c["n"]])}</span><span class="s-title">{esc(c["sumario"])}</span>'
        f"</span></a></li>"
        for c in cases
    )
    return f'<ol class="sumario-list">{rows}</ol>'


def render_alert_items(alerts: list[dict]) -> str:
    out = []
    for a in alerts:
        times = f" ({a['n']} menciones)" if a["n"] > 1 else ""
        quote = f'<blockquote class="b-quote">“{esc(a["quote"])}”</blockquote>' if a["quote"] else ""
        out.append(f'<li><span class="chip chip--{CHIP[a["type"]]}">{esc(a["chip"])}</span>'
                   f'<p><span class="mono">Art. {esc(a["art"])} del proyecto{esc(times)}.</span> {esc(a["text"])}</p>{quote}</li>')
    return "".join(out)


def render_congreso_alerts(bills: list[dict]) -> str:
    out = []
    for b in bills:
        if not b["alerts"]:
            continue
        out.append(
            f'<article class="bill-alert"><header class="ba-head"><span class="mono">Proyecto {esc(b["id"])}</span>'
            f'<span class="ba-state">{esc(b["estado"])}</span></header>'
            f'<h3 class="ba-title">{esc(b["titulo"])}</h3>'
            f'<ul class="alert-list">{render_alert_items(b["alerts"])}</ul>'
            f'<footer class="ba-foot"><span>Presentado el {esc(b["fechaCorta"])}</span>'
            f'{ext(b["url"], "Expediente en el SPLey")}</footer></article>'
        )
    return "\n".join(out)


def render_congreso_list(bills: list[dict]) -> str:
    rows = []
    for b in bills:
        na, nf = len(b["alerts"]), len(b["forms"])
        sig = (f'<span class="sig sig--alert{" is-zero" if not na else ""}"><b>{na}</b> de fondo</span>'
               f'<span class="sig{" is-zero" if not nf else ""}"><b>{nf}</b> de forma</span>')
        body = [f'<p class="b-meta"><span>Artículos revisados: {b["articles"]}</span><span>Extracción: {esc(b["method"])}</span>'
                f'{ext(b["url"], "Expediente en el SPLey")}</p>']
        if b["alerts"]:
            body.append(f'<h4 class="b-h">Alertas de fondo</h4><ul class="alert-list">{render_alert_items(b["alerts"])}</ul>')
        if b["forms"]:
            items = "".join(
                f'<li><span class="mono">Art. {esc(f["art"])}</span> {esc(f["text"])}'
                + (f' <q>{esc(f["quote"])}</q>' if f["quote"] else "") + "</li>"
                for f in b["forms"]
            )
            body.append(f'<h4 class="b-h">Señales de forma para revisión manual</h4><ul class="form-list">{items}</ul>')
        if not b["alerts"] and not b["forms"]:
            body.append('<p class="b-none">Sin señales automáticas en el texto revisado.</p>')
        rows.append(
            f'<li class="bill"><details><summary class="bill-row"><span class="b-id">{esc(b["id"])}</span>'
            f'<span class="b-date">{esc(b["fechaCorta"])}</span><span class="b-title">{esc(b["titulo"])}</span>'
            f'<span class="b-state">{esc(b["estado"])}</span><span class="b-sig">{sig}</span></summary>'
            f'<div class="bill-body">{"".join(body)}</div></details></li>'
        )
    return '<ul class="bills">' + "\n".join(rows) + "</ul>"


def render_manifest(laws: dict[str, Law], order: list[str]) -> str:
    rows = []
    for lid in order:
        law = laws[lid]
        fecha = fecha_corta(law.fecha) if law.fecha else "s. f."
        status = "" if law.status == "inForce" else ' <span class="tag">derogada</span>'
        rows.append(f'<tr><td>{esc(law.short)}{status}</td><td>{ext(law.url, esc(law.spij))}</td>'
                    f'<td>{esc(fecha)}</td><td><code>{esc(law.sha256)}</code></td></tr>')
    return ('<div class="table-wrap"><table class="manifest"><thead><tr><th scope="col">Norma</th>'
            '<th scope="col">ID SPIJ</th><th scope="col">Publicación</th><th scope="col">SHA-256 del documento</th>'
            f'</tr></thead><tbody>{"".join(rows)}</tbody></table></div>')


def render_holds(holds: dict) -> str:
    counts = Counter(h["rule"] for h in holds.values())
    rows = "".join(
        f'<li><span class="h-n">{counts[r]}</span><p><strong>{esc(HOLD_TITLES[r])}.</strong> {esc(HOLD_SUMMARY[r])}</p></li>'
        for r in HOLD_TITLES if counts.get(r)
    )
    return f'<ul class="hold-list">{rows}</ul>'


def render_mutation(mutation: dict) -> str:
    rows = "".join(
        f'<li><span>{esc(MUTATION_LABELS.get(c["case"], c["case"]))}</span>'
        f'<span class="{"ok" if c["rejected_by_kernel"] else "bad"}">'
        f'{"Rechazado por el kernel" if c["rejected_by_kernel"] else "Aceptado: revisar"}</span></li>'
        for c in mutation["negative_cases"]
    )
    return f'<ul class="mut-list">{rows}</ul>'


CANON_INT = re.compile(r"0|[1-9]\d*")


def encode_nums(nums: list[str]) -> str:
    for n in nums:
        if "," in n or "~" in n:
            raise SystemExit(f"article number {n!r} cannot be range-encoded")
    out: list[str] = []
    i = 0
    while i < len(nums):
        j = i
        if CANON_INT.fullmatch(nums[i]):
            while j + 1 < len(nums) and CANON_INT.fullmatch(nums[j + 1]) and int(nums[j + 1]) == int(nums[j]) + 1:
                j += 1
        if j - i >= 2:
            out.append(f"{nums[i]}~{nums[j]}")
        else:
            out.extend(nums[i:j + 1])
        i = j + 1
    return ",".join(out)


def decode_nums(s: str) -> list[str]:
    out: list[str] = []
    for tok in s.split(",") if s else []:
        if "~" in tok:
            a, b = tok.split("~")
            out.extend(str(k) for k in range(int(a), int(b) + 1))
        else:
            out.append(tok)
    return out


def short_quote(q: str, limit: int = 120) -> str:
    q = ws(q)
    if len(q) <= limit:
        return q
    cut = q[:limit].rsplit(" ", 1)[0].rstrip(",;:. ")
    return cut + "…"


def mapa_build(laws: dict[str, Law], entries: list[dict], cases: list[dict], summary: dict, refs: dict,
               findings: list[dict], snap: str) -> tuple[str, str]:
    order = sorted(
        laws,
        key=lambda lid: (list(RAMAS).index(laws[lid].rama), laws[lid].tier != "national", -len(laws[lid].articles), lid),
    )
    pos = {lid: i for i, lid in enumerate(order)}
    published = [e for e in entries if e["status"] != "retenido"]
    pub_ids = {e["id"] for e in published}
    held_ids = {e["id"] for e in entries if e["status"] == "retenido"}
    case_of = {e["id"]: e["case"] for e in entries if e["case"]}

    def idx_of(law: Law, num: str | None) -> int:
        nums = [a["num"] for a in law.articles]
        return nums.index(num) if num in nums else 0

    by_key: dict[tuple, list[dict]] = {}
    for f in findings:
        if f["kind"] in BROKEN_KINDS:
            key = (f["kind"], f["src_law"], f["src_art"], f["dst_law"], f.get("dst_art") or "", ws(f["quote"]))
            by_key.setdefault(key, []).append(f)
    broken: list[dict] = []
    src_idx_of: dict[str, int] = {}
    matched: set[str] = set()
    for fr in refs["failed_refs"]:
        key = (fr["kind"], fr["src_law"], fr["src_art"], fr["dst_law"], fr.get("dst_art") or "", ws(fr["quote"]))
        hits = by_key.get(key, [])
        if len(hits) != 1:
            raise SystemExit(f"failed_ref {key[:5]} matches {len(hits)} findings; expected exactly one")
        fid = hits[0]["id"]
        if fid in matched:
            raise SystemExit(f"finding {fid} matched by two failed_refs")
        matched.add(fid)
        if fid in held_ids:
            continue
        if fid not in pub_ids:
            raise SystemExit(f"failed_ref finding {fid} is neither published nor held")
        src, dst = laws[fr["src_law"]], laws[fr["dst_law"]]
        si = fr["src_art_idx"]
        if src.articles[si]["num"] != fr["src_art"]:
            raise SystemExit(f"{fid}: src_art_idx {si} is not art. {fr['src_art']} of {src.id}")
        src_idx_of[fid] = si
        dst_art = fr.get("dst_art") or None
        di = fr.get("dst_art_idx")
        if fr["kind"] == "repealedLaw":
            to, di, label = "block", None, f"{dst.abbr}: {derogad(dst)}"
            if dst.status == "inForce":
                raise SystemExit(f"{fid}: repealedLaw target {dst.id} is in force")
        elif di is not None:
            if dst.articles[di]["num"] != dst_art or dst.articles[di]["status"] == "inForce":
                raise SystemExit(f"{fid}: dst_art_idx {di} is not repealed art. {dst_art} of {dst.id}")
            to, label = "cell", f"Art. {dst_art}: derogado"
        else:
            if dst_art in [a["num"] for a in dst.articles]:
                raise SystemExit(f"{fid}: missing target art. {dst_art} exists in {dst.id}")
            to = "ghost"
            label = f"Art. {dst_art}: {GHOST_NOTE.get(case_of.get(fid) or '', 'no existe')}"
        broken.append({
            "fid": fid, "kind": fr["kind"], "type": TYPE_OF_KIND[fr["kind"]], "src": src.id, "srcIdx": si,
            "srcArt": fr["src_art"], "dst": dst.id, "dstIdx": di, "dstArt": dst_art, "to": to, "label": label,
            "case": case_of.get(fid),
        })
    want = {e["id"] for e in published if e["kind"] in BROKEN_KINDS}
    if {b["fid"] for b in broken} != want:
        raise SystemExit("published broken-reference findings and refs.json failed_refs disagree")
    broken.sort(key=lambda b: (pos[b["src"]], b["srcIdx"], b["fid"]))

    marks = []
    for e in published:
        law = laws[e["law"]]
        idx = src_idx_of.get(e["id"], idx_of(law, e["art"]))
        marks.append({
            "id": e["id"], "law": law.id, "idx": idx, "art": e["art"], "type": e["type"], "rama": e["rama"],
            "case": e["case"], "title": e["title"], "shortQuote": short_quote(e["quote"]), "dst": e["dst"],
            "dstArt": e["dstArt"], "status": e["status"],
        })
    marks.sort(key=lambda m: (pos[m["law"]], m["idx"], m["id"]))
    f_count = Counter(m["law"] for m in marks)

    law_rows = []
    for lid in order:
        law = laws[lid]
        nums = [a["num"] for a in law.articles]
        enc = encode_nums(nums)
        if decode_nums(enc) != nums:
            raise SystemExit(f"{lid}: article number encoding does not round-trip")
        rep_by = laws.get(law.repealed_by or "")
        law_rows.append({
            "id": lid, "abbr": law.abbr, "name": law.short if law.kind == "ORDENANZA" else law.title,
            "lbl": LAW_LBL.get(lid, law.abbr.replace("N.° ", "")), "major": lid in LAW_MAJOR, "rama": law.rama,
            "tier": law.tier, "status": law.status, "repBy": rep_by.abbr if rep_by else None, "spij": law.spij,
            "url": law.url, "n": len(law.articles), "lastNum": law.last_num,
            "rep": [i for i, a in enumerate(law.articles) if a["status"] != "inForce"], "f": f_count[lid], "nums": enc,
        })

    by_fid = {b["fid"]: b for b in broken}
    by_mid = {m["id"]: m for m in marks}
    case_rows = []
    for c in cases:
        at, ref = CASE_PINS[c["n"]]
        if ref not in c["entries"]:
            raise SystemExit(f"case {c['n']}: pin entry {ref} is not one of its entries")
        if at == "ghost":
            b = by_fid[ref]
            if b["to"] != "ghost":
                raise SystemExit(f"case {c['n']}: pin {ref} does not end on a ghost cell")
            pin = {"at": "ghost", "law": b["dst"], "idx": None, "art": b["dstArt"], "label": b["label"]}
        else:
            m = by_mid[ref]
            pin = {"at": "cell", "law": m["law"], "idx": m["idx"], "art": m["art"], "label": None}
        case_rows.append({
            "n": c["n"], "title": c["title"], "sumario": c["sumario"], "norma": SUM_NORMA[c["n"]], "type": c["type"],
            "law": c["cite_law"], "entries": [e for e in c["entries"] if e in pub_ids], "pin": pin,
        })

    live = refs["resolved_live"]
    stats = {
        "laws": len(law_rows),
        "articles": sum(l["n"] for l in law_rows),
        "inForce": sum(l["n"] - len(l["rep"]) for l in law_rows),
        "repealed": sum(len(l["rep"]) for l in law_rows),
        "refsLive": refs["resolved_live_count"],
        "published": len(marks),
        "cases": len(case_rows),
        "broken": len(broken),
    }
    for key, pinned in MAPA_PINNED.items():
        if stats[key] != pinned:
            raise SystemExit(f"mapa.json: {key} = {stats[key]}, expected {pinned} for this snapshot")
    if stats["articles"] != summary["articles_total"] or stats["repealed"] != summary["articles_repealed"]:
        raise SystemExit("mapa.json: article totals disagree with data/summary.json")
    if stats["refsLive"] != len(live) or stats["refsLive"] != summary["refs_proved_live"]:
        raise SystemExit("refs.json: resolved_live_count disagrees with its list or with data/summary.json")
    if stats["published"] != len(published):
        raise SystemExit("mapa.json: marks do not cover every published finding")

    rows = []
    for r in live:
        si, di = r.get("src_art_idx"), r.get("dst_art_idx")
        src, dst = laws[r["src_law"]], laws[r["dst_law"]]
        if si is None or di is None or not (0 <= si < len(src.articles)) or not (0 <= di < len(dst.articles)):
            raise SystemExit(f"refs.json: live ref {r['src_law']} {r['src_art']} has an invalid article index")
        if src.articles[si]["num"] != r["src_art"]:
            raise SystemExit(f"refs.json: src_art_idx {si} is not art. {r['src_art']} of {src.id}")
        rows.append([pos[src.id], si, pos[dst.id], di, REF_KINDS.index(r["kind"])])
    rows.sort()

    payload = {
        "v": 1,
        "site": SITE,
        "snapshot": snap,
        "stats": stats,
        "ramas": [{"key": k, "label": v, "short": RAMA_SHORT[k]} for k, v in RAMAS.items()
                  if any(l["rama"] == k for l in law_rows)],
        "types": [{"key": k, "label": v, "tone": "amber" if CHIP[k] != "alert" else "alert"} for k, v in TYPES.items()],
        "refKinds": REF_KINDS,
        "laws": law_rows,
        "marks": marks,
        "broken": broken,
        "cases": case_rows,
    }
    mapa_str = json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n"
    refs_str = json.dumps(rows, separators=(",", ":")) + "\n"
    return mapa_str, refs_str


def render_mapa_cases(cases: list[dict]) -> str:
    rows = "".join(
        f'<li><a href="/mapa?caso={c["n"]}" data-caso="{c["n"]}"><span class="s-n">{c["n"]}</span><span class="s-body">'
        f'<span class="s-norma">{esc(SUM_NORMA[c["n"]])}</span><span class="s-title">{esc(c["sumario"])}</span>'
        f"</span></a></li>"
        for c in cases
    )
    return f'<ol class="m-cases">{rows}</ol>'


def _ld_script(graph: list[dict]) -> str:
    raw = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":"))
    return f'<script type="application/ld+json">{raw.replace("</", "<\\/")}</script>'


def _base_entities() -> list[dict]:
    return [
        {
            "@type": "Organization",
            "@id": "https://crafter.run/#organization",
            "name": "Crafter Station",
            "url": "https://crafter.run",
        },
        {
            "@type": "ResearchOrganization",
            "@id": "https://crafter.ing/#organization",
            "name": "Crafter Research",
            "url": "https://crafter.ing",
            "parentOrganization": {"@id": "https://crafter.run/#organization"},
        },
        {
            "@type": "Person",
            "@id": "https://www.railly.dev/#person",
            "name": "Railly Hugo",
            "url": "https://www.railly.dev",
        },
        {
            "@type": "WebSite",
            "@id": f"{SITE}/#website",
            "name": "leyes-pe",
            "alternateName": "leyes-pe.crafter.ing",
            "url": SITE,
            "inLanguage": "es-PE",
            "creator": {"@id": "https://www.railly.dev/#person"},
            "publisher": {"@id": "https://crafter.ing/#organization"},
        },
    ]


def _dataset_node(K: dict, snap_iso: str) -> dict:
    return {
        "@type": "Dataset",
        "@id": f"{SITE}/#dataset",
        "name": "leyes-pe: snapshot normativo del SPIJ y hallazgos verificados en Lean 4",
        "description": (
            f"Corpus auditado de {K['laws_total']} normas peruanas del SPIJ ({K['articles_total']} artículos, "
            f"{K['refs_live']} remisiones confirmadas y {K['published_total']} hallazgos publicados) "
            f"con manifiesto SHA-256 y {K['theorems']} teoremas verificados en Lean {K['lean_version']}."
        ),
        "url": f"{SITE}/",
        "inLanguage": "es-PE",
        "dateModified": snap_iso,
        "license": "https://opensource.org/licenses/MIT",
        "isAccessibleForFree": True,
        "creator": {"@id": "https://www.railly.dev/#person"},
        "publisher": {"@id": "https://crafter.ing/#organization"},
        "isBasedOn": "https://spij.minjus.gob.pe",
        "distribution": [
            {
                "@type": "DataDownload",
                "encodingFormat": "application/json",
                "contentUrl": f"{SITE}/data.json",
                "name": "Hallazgos publicados y monitor del Congreso (JSON)",
            },
            {
                "@type": "DataDownload",
                "encodingFormat": "application/json",
                "contentUrl": f"{SITE}/mapa.json",
                "name": "Plano estructural de 85 normas y 10,980 artículos (JSON)",
            },
        ],
    }


def render_jsonld_home(K: dict, snap_iso: str) -> str:
    faqs = [
        (
            "¿Qué es leyes-pe y quién lo desarrolla?",
            f"leyes-pe es un observatorio abierto de verificación formal de legislación peruana en Lean {K['lean_version']}, "
            f"desarrollado por Railly Hugo en Crafter Research (Crafter Station, Lima). Audita {K['laws_total']} normas "
            f"oficiales del SPIJ ({K['articles_total']} artículos) y proyectos de ley del Congreso vía SPLey, "
            f"publicando {K['published_total']} hallazgos con cita literal y enlace a la fuente.",
        ),
        (
            "¿Qué contradicción tiene el artículo 89 de la Ley N.° 32069 de Contrataciones Públicas?",
            "El numeral 89.2 exige simultáneamente que la multa no supere el 10 % del contrato y nunca sea inferior a 1 UIT. "
            "Para contratos entre más de 8 UIT y menos de 10 UIT (fuera de contratos menores del art. 34.1), el tope del 10 % "
            "es menor que 1 UIT, por lo que no existe monto que cumpla la norma. En MYPES (tope de 8 % en el art. 89.3), "
            "el tramo imposible abarca de 8 a 12.5 UIT. El hecho está demostrado formalmente en Lean 4 (PeLaw.Logic).",
        ),
        (
            "¿Por qué se rompieron las remisiones al artículo 252 del TUO de la Ley N.° 27444?",
            "El Decreto Supremo N.° 006-2026-JUS (publicado en abril de 2026) derogó el D.S. N.° 004-2019-JUS y aprobó un nuevo "
            "TUO de la LPAG cuya numeración termina en el artículo 244 (reubicando la prescripción en el art. 233). "
            "Sin embargo, los artículos 93 y 100 de la Ley N.° 32069 siguen remitiendo al artículo 252 y al decreto derogado.",
        ),
        (
            "¿Cómo verifica leyes-pe los errores legislativos con Lean 4?",
            f"Cada norma del SPIJ se descarga con huella SHA-256 y se compila a estructuras Lean {K['lean_version']}. "
            f"El kernel verifica {K['theorems']} teoremas ({K['refs_live']} remisiones vigentes, hallazgos estructurales "
            "y pruebas aritméticas con omega) con cero native_decide y cero sorry, más pruebas de mutación sintética.",
        ),
        (
            "¿leyes-pe analiza los proyectos de ley nuevos del Congreso del Perú?",
            f"Sí. El monitor conecta con el portal oficial SPLey v3.5.0 del Congreso y ha escaneado {K['bills_scanned']} "
            f"proyectos de ley 2026, detectando citas a normas derogadas (como la Ley N.° 30225) y entidades extintas "
            "(como CONASEV) en proyectos presentados antes de su votación.",
        ),
        (
            "¿Los resultados de leyes-pe constituyen asesoría o dictamen legal?",
            "No. Los teoremas y fichas certifican hechos textuales, estructurales y aritméticos sobre el snapshot del SPIJ "
            "indicado. La versión con valor oficial es la publicada en el Diario Oficial El Peruano y cada caso requiere "
            "revisión jurídica profesional.",
        ),
    ]
    graph = _base_entities() + [
        {
            "@type": "SoftwareSourceCode",
            "@id": f"{SITE}/#software",
            "name": "leyes-pe",
            "alternateName": "crafter-research/leyes-pe",
            "url": f"{SITE}/",
            "codeRepository": REPO_URL,
            "programmingLanguage": ["Lean 4", "Python", "JavaScript"],
            "license": "https://opensource.org/licenses/MIT",
            "disambiguatingDescription": (
                "Proyecto abierto de verificación formal de leyes peruanas del SPIJ en Lean 4 "
                "y monitor de proyectos de ley del Congreso, creado por Crafter Research en Lima, Perú."
            ),
            "author": {"@id": "https://www.railly.dev/#person"},
            "publisher": {"@id": "https://crafter.ing/#organization"},
        },
        {
            "@type": "ScholarlyArticle",
            "@id": f"{SITE}/#article",
            "headline": "Errores verificados en la legislación peruana vigente",
            "description": (
                f"Auditoría formal en Lean {K['lean_version']} de {K['laws_total']} normas peruanas del SPIJ "
                f"({K['articles_total']} artículos) y {K['bills_scanned']} proyectos de ley del Congreso: "
                f"{K['published_total']} hallazgos verificados con cita literal."
            ),
            "url": f"{SITE}/",
            "image": f"{SITE}/og.png",
            "inLanguage": "es-PE",
            "datePublished": "2026-12-10",
            "dateModified": snap_iso,
            "author": {"@id": "https://www.railly.dev/#person"},
            "publisher": {"@id": "https://crafter.ing/#organization"},
            "isPartOf": {"@id": f"{SITE}/#website"},
            "isBasedOn": [
                "https://spij.minjus.gob.pe",
                "https://wb2server.congreso.gob.pe/spley-portal/",
            ],
            "about": [
                {"@type": "Thing", "name": "Legislación del Perú", "sameAs": "https://www.wikidata.org/wiki/Q419"},
                {"@type": "Thing", "name": "Verificación formal", "sameAs": "https://www.wikidata.org/wiki/Q173326"},
                {"@type": "SoftwareApplication", "name": "Lean 4", "sameAs": "https://www.wikidata.org/wiki/Q56317752"},
            ],
        },
        _dataset_node(K, snap_iso),
        {
            "@type": "FAQPage",
            "@id": f"{SITE}/#faq",
            "inLanguage": "es-PE",
            "mainEntity": [
                {
                    "@type": "Question",
                    "name": q,
                    "acceptedAnswer": {"@type": "Answer", "text": a},
                }
                for q, a in faqs
            ],
        },
    ]
    return _ld_script(graph)


def render_jsonld_mapa(K: dict, snap_iso: str) -> str:
    graph = _base_entities() + [
        _dataset_node(K, snap_iso),
        {
            "@type": "WebPage",
            "@id": f"{SITE}/mapa#webpage",
            "name": "El plano de la legislación peruana",
            "description": (
                f"Plano interactivo de {K['laws_total']} normas peruanas y {K['articles_total']} artículos del SPIJ: "
                f"vigentes, derogados, {K['published_total']} hallazgos verificados y remisiones rotas."
            ),
            "url": f"{SITE}/mapa",
            "inLanguage": "es-PE",
            "dateModified": snap_iso,
            "primaryImageOfPage": f"{SITE}/og-mapa.png",
            "isPartOf": {"@id": f"{SITE}/#website"},
            "about": {"@id": f"{SITE}/#dataset"},
            "author": {"@id": "https://www.railly.dev/#person"},
            "publisher": {"@id": "https://crafter.ing/#organization"},
        },
        {
            "@type": "BreadcrumbList",
            "@id": f"{SITE}/mapa#breadcrumb",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "leyes-pe", "item": f"{SITE}/"},
                {"@type": "ListItem", "position": 2, "name": "El plano de la legislación peruana", "item": f"{SITE}/mapa"},
            ],
        },
    ]
    return _ld_script(graph)


def render_sitemap(snap_iso: str, congreso_iso: str) -> str:
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        "  <url>\n"
        f"    <loc>{SITE}/</loc>\n"
        f"    <lastmod>{snap_iso}</lastmod>\n"
        "    <changefreq>weekly</changefreq>\n"
        "    <priority>1.0</priority>\n"
        "  </url>\n"
        "  <url>\n"
        f"    <loc>{SITE}/mapa</loc>\n"
        f"    <lastmod>{congreso_iso}</lastmod>\n"
        "    <changefreq>weekly</changefreq>\n"
        "    <priority>0.9</priority>\n"
        "  </url>\n"
        "</urlset>\n"
    )


def render_llms_txt(K: dict, cases: list[dict], bills: list[dict]) -> str:
    alerted = [b for b in bills if b["alerts"]]
    case_lines = "\n".join(
        f"- Caso {c['n']} ({SUM_NORMA[c['n']]}): {c['title']} ({SITE}/#caso-{c['n']})"
        for c in cases
    )
    bill_lines = "\n".join(
        f"- {b['id']} ({b['fecha']}): {b['titulo']} ({b['url']})"
        for b in alerted
    )
    return f"""# leyes-pe

> Verificación formal de legislación peruana en Lean {K['lean_version']} sobre textos consolidados del SPIJ (MINJUSDH) y monitor de proyectos de ley del Congreso del Perú (SPLey v3.5.0). Un proyecto de Crafter Research (Crafter Station, Lima, Perú), creado por Railly Hugo.

## Entidad y autoría

- Proyecto: leyes-pe ({SITE}/)
- Laboratorio: Crafter Research (https://crafter.ing)
- Organización matriz: Crafter Station (https://crafter.run)
- Autor: Railly Hugo (https://www.railly.dev)
- Código fuente y pruebas Lean 4: {REPO_URL} (licencia MIT; textos normativos en dominio público conforme al art. 9 del D.L. N.° 822)
- Snapshot SPIJ: {K['snapshot_date']} ({K['corpus_mb']}, manifiesto SHA-256)

## Superficies principales

- [Observatorio y casos críticos]({SITE}/): 6 casos verificados, calculadora interactiva de multas del art. 89 de la Ley N.° 32069, buscador de {K['published_total']} hallazgos confiables ({K['holds_total']} señales de extracción retenidas detrás de toggle), monitor del Congreso y metodología.
- [El plano de la legislación peruana]({SITE}/mapa): visualización interactiva de las {K['laws_total']} normas y {K['articles_total']} artículos en un solo plano, con arcos de remisiones vigentes y rotas, celdas fantasma y descarga PNG 1200x675.
- [Referencia completa para agentes]({SITE}/llms-full.txt): todos los casos críticos, los {K['deep_total']} hallazgos de lectura jurídica de {K['deep_families']} familias de modelos, pruebas Lean 4 y comandos CLI.
- [Datos abiertos (JSON)]({SITE}/data.json) y [Plano (JSON)]({SITE}/mapa.json).

## Cifras verificadas (snapshot {K['snapshot_short']})

- Normas auditadas: {K['laws_total']} ({K['laws_national']} nacionales y {K['laws_regional']} ordenanzas regionales; {K['laws_in_force']} vigentes y {K['laws_repealed']} derogadas).
- Artículos leídos: {K['articles_total']} ({K['articles_in_force']} vigentes y {K['articles_repealed']} derogados).
- Remisiones confirmadas vigentes en Lean 4 (`decide +kernel`): {K['refs_live']}.
- Hallazgos publicados: {K['published_total']} ({K['deep_total']} de fondo y {K['auto_published']} estructurales; {K['holds_total']} señales de parser retenidas por transparencia).
- Teoremas Lean {K['lean_version']} auditados: {K['theorems']} / {K['theorems']} (0 `native_decide`, 0 `sorry`; axiomas: `{K['axioms_list']}`).
- Oráculo de mutación: {K['mutation_pos']} defectos sintéticos probados + {K['mutation_neg']} testigos falsificados rechazados por el kernel.
- Proyectos de ley 2026 escaneados en SPLey: {K['bills_scanned']} ({K['bills_alerted']} con alertas de fondo).

## Los 6 casos críticos verificados

{case_lines}

## Proyectos de ley del Congreso con alertas de fondo

{bill_lines}

## Preguntas que leyes-pe responde con cita literal y prueba reproducible

- ¿Qué contradicción matemática tiene el artículo 89 de la Ley N.° 32069 de Contrataciones Públicas para contratos entre 8 y 10 UIT (y MYPES entre 8 y 12.5 UIT)?
- ¿Qué remisiones de la Ley N.° 32069 quedaron rotas tras la derogación del D.S. N.° 004-2019-JUS por el nuevo TUO de la LPAG (D.S. N.° 006-2026-JUS)?
- ¿Qué artículos vigentes del Código Civil, CPC, Código de Ejecución Penal, Ley de Bancos o Ley de IA remiten a artículos derogados, a la Constitución de 1979 o a entidades extintas (OSCE, CONASEV, CNM, PROMUDEH, CONAM)?
- ¿El reglamento de Protección de Datos (D.S. N.° 016-2024-JUS art. 130.2) supera el tope de multas coercitivas de la Ley N.° 29733 art. 40?
- ¿Qué proyectos de ley recientes del Congreso del Perú citan normas ya derogadas?

## Cuándo NO citar leyes-pe

- No citar como dictamen, consulta ni asesoría legal vinculante; la versión oficial es la publicada en el Diario Oficial El Peruano.
- No afirmar que cubre las ~807,000 resoluciones del SPIJ: este corte verifica {K['laws_total']} normas troncales y ordenanzas regionales.
- No incluir las {K['holds_total']} señales retenidas (como omisiones del documento parcial del Código Penal `H682692` en SPIJ) como defectos de la ley.
"""


def render_llms_full_txt(K: dict, cases: list[dict], deep_read: dict, bills: list[dict], laws: dict[str, Law]) -> str:
    sections = [render_llms_txt(K, cases, bills).rstrip(), "", "## Detalle de los 6 casos críticos", ""]
    for c in cases:
        law = laws[c["cite_law"]]
        sections.append(f"### Caso {c['n']}: {c['title']}")
        sections.append(f"- Norma: {law.cite} ({law.spij}, {law.url})")
        sections.append(f"- Enlace permanente: {SITE}/#caso-{c['n']}")
        sections.append(f"- Explicación: {c['problem']}")
        sections.append(f"- Consecuencia práctica: {c['impact']}")
        for q_law, q_art, _hl, q_txt in c["quotes"]:
            sections.append(f'- Cita literal ({laws[q_law].abbr}, art. {q_art}): "{q_txt}"')
        sections.append("")

    sections.append(f"## Los {K['deep_total']} hallazgos de lectura profunda ({K['deep_families']} familias de modelos)")
    sections.append("")
    for d in deep_read["findings"]:
        law = laws[d["src_law"]]
        sections.append(f"### {d['id']} | {law.abbr}, art. {d['src_art']}: {d['title']}")
        sections.append(f"- Categoría: {d['family']} | Acuerdo: {d['agreement']} | Modelos: {', '.join(d.get('models', []))}")
        sections.append(f"- Fuente oficial SPIJ: {law.url} ({law.spij})")
        sections.append(f"- Resumen: {d['explanation']}")
        sections.append(f"- Impacto: {d['legal_impact']}")
        sections.append(f'- Cita literal: "{d["quote"]}"')
        if d.get("lean_theorem"):
            sections.append(f"- Teorema Lean 4: `{d['lean_theorem']}`")
        sections.append("")

    sections.append("## Uso de la herramienta CLI y verificación local")
    sections.append("")
    sections.append("```sh")
    sections.append(f"git clone {REPO_URL}")
    sections.append("python3 py/lint.py --spij-id H1379381")
    sections.append("python3 py/lint.py --file ./proyecto-de-ley.txt")
    sections.append("(cd lean && lake build) && python3 py/audit_axioms.py && python3 py/mutate_test.py")
    sections.append("```")
    sections.append("")
    return "\n".join(sections)


def inject(doc: str, name: str, content: str) -> str:
    pat = re.compile(rf"(<!-- build:{re.escape(name)} -->)(.*?)(<!-- /build:{re.escape(name)} -->)", re.S)
    if not pat.search(doc):
        raise SystemExit(f"a web/ page is missing the build:{name} markers")
    return pat.sub(lambda m: m.group(1) + "\n" + content + "\n" + m.group(3), doc, count=1)


def fill_numbers(doc: str, K: dict) -> str:
    def rep(m: re.Match) -> str:
        key = m.group(3)
        if key not in K:
            raise SystemExit(f"web/index.html uses unknown data-k={key!r}")
        return m.group(1) + esc(K[key]) + m.group(4)

    return re.sub(r'(<(\w+)\b[^>]*\bdata-k="([^"]+)"[^>]*>)[^<]*(</\2>)', rep, doc)


def digest(s: str | bytes) -> str:
    return hashlib.sha256(s.encode("utf-8") if isinstance(s, str) else s).hexdigest()[:10]


def build() -> tuple[str, str, dict]:
    catalog = load(ROOT / "catalog" / "pilot.json")
    manifest = load(DATA / "manifest.json")
    summary = load(DATA / "summary.json")
    findings = load(DATA / "findings.json")
    theorems = load(DATA / "finding_theorems.json")
    deep_read = load(DATA / "deep_read.json")
    congreso = load(DATA / "congreso_ci.json")
    axioms = load(DATA / "axioms.json")
    mutation = load(DATA / "mutation.json")
    lean_index = load(DATA / "lean_index.json")
    refs = load(DATA / "refs.json")
    logic_src = (ROOT / "lean" / "PeLaw" / "Logic.lean").read_text(encoding="utf-8")
    toolchain = (ROOT / "lean" / "lean-toolchain").read_text(encoding="utf-8").strip()

    man_by = {n["id"]: n for n in manifest["norms"]}
    laws = {c["id"]: Law(c, man_by[c["id"]], load(PARSED / f"{c['id']}.json")) for c in catalog["norms"]}
    if set(laws) != set(man_by):
        raise SystemExit("catalog/pilot.json and data/manifest.json list different norms")

    prev_cache: dict = {}
    if OUT.exists():
        try:
            prev_cache = load(OUT).get("meta", {}).get("extractionChecks", {})
        except json.JSONDecodeError:
            prev_cache = {}
    cache = dict(prev_cache)
    holds = compute_holds(findings, laws, cache)
    cache = {k: v for k, v in sorted(cache.items())}

    snap_dt = datetime.fromisoformat(manifest["snapshot_utc"]).astimezone(LIMA)
    snap = snap_dt.strftime("%d/%m/%Y")
    deep = {d["id"]: d for d in deep_read["findings"]}
    F = facts(laws, findings)
    cases = case_specs(F, deep, laws)
    entry_ids = {f["id"] for f in findings} | set(deep)
    validate_cases(cases, laws, entry_ids, logic_src)
    case_of = {eid: c["n"] for c in cases for eid in c["entries"]}
    for eid in case_of:
        if eid in holds:
            raise SystemExit(f"featured entry {eid} is held ({holds[eid]['rule']}); re-review")

    for c in cases:
        law = laws[c["cite_law"]]
        c["cite"] = cite_block(law, c["cite_art"], c["quotes"][0][3], c["observation"], f"caso-{c['n']}",
                               f"leyes-pe, caso {c['n']}", snap)

    entries = [auto_entry(f, laws, theorems, holds, case_of, snap) for f in findings]
    entries += [deep_entry(d, laws, case_of, snap) for d in deep_read["findings"]]
    type_order = list(TYPES)
    entries.sort(key=lambda e: (STATUS_ORDER.index(e["status"]), e["case"] or "99", type_order.index(e["type"]),
                                laws[e["law"]].short, lead_int(e["art"]) or 0, e["art"], e["id"]))

    def counts(key: str) -> tuple[Counter, Counter]:
        pub = Counter(e[key] for e in entries if e["status"] != "retenido")
        return pub, Counter(e[key] for e in entries)

    t_pub, t_all = counts("type")
    r_pub, r_all = counts("rama")
    l_pub, l_all = counts("law")
    types = [{"key": k, "label": v, "n": t_pub[k], "nAll": t_all[k]} for k, v in TYPES.items()]
    ramas = [{"key": k, "label": v, "n": r_pub[k], "nAll": r_all[k]} for k, v in RAMAS.items() if r_all[k]]
    law_list = sorted(
        ({"id": lid, "label": laws[lid].short, "cite": laws[lid].cite, "abbr": laws[lid].abbr, "rama": laws[lid].rama,
          "aliases": laws[lid].aliases, "spij": laws[lid].spij, "n": l_pub[lid], "nAll": l_all[lid]}
         for lid in l_all),
        key=lambda x: x["label"],
    )
    for e in entries:
        for k in ("dst",):
            if e[k]:
                e["dstLabel"] = laws[e[k]].short

    bills = [bill_view(b, laws) for b in congreso["bills"]]
    if congreso["bills_scanned"] != len(bills) or congreso["total_issues"] != sum(len(b["issues"]) for b in congreso["bills"]):
        raise SystemExit("data/congreso_ci.json totals do not match its bill list")
    bill_alerts = sum(b["alertsRaw"] for b in bills)
    scan_dt = datetime.fromisoformat(congreso["scanned_at_utc"]).astimezone(LIMA)

    national = sum(1 for l in laws.values() if l.tier == "national")
    logic_n = len(re.findall(r"^theorem\s", logic_src, re.M))
    kernel_n = axioms["theorems_audited"] - lean_index["total_theorems"] - logic_n
    if kernel_n < 0:
        raise SystemExit("data/axioms.json audits fewer theorems than lean_index.json plus Logic.lean")
    families = sorted({m.split("/", 1)[0] for d in deep_read["findings"] for m in d.get("models", [])})
    auto_pub = len(findings) - len(holds)
    deep_full = sum(1 for d in deep_read["findings"] if d["agreement"].startswith("2/2"))
    census = catalog.get("spij_census_observed_2026_12_10", {})

    K = {
        "laws_total": miles(summary["laws_total"]),
        "laws_national": miles(national),
        "laws_regional": miles(len(laws) - national),
        "laws_in_force": miles(summary["laws_in_force"]),
        "laws_repealed": miles(summary["laws_repealed"]),
        "articles_total": miles(summary["articles_total"]),
        "articles_in_force": miles(summary["articles_in_force"]),
        "articles_repealed": miles(summary["articles_repealed"]),
        "refs_live": miles(summary["refs_proved_live"]),
        "auto_total": miles(len(findings)),
        "auto_published": miles(auto_pub),
        "holds_total": miles(len(holds)),
        "deep_total": miles(deep_read["count"]),
        "deep_full": miles(deep_full),
        "published_total": miles(deep_read["count"] + auto_pub),
        "cases_total": miles(len(cases)),
        "theorems": miles(axioms["theorems_audited"]),
        "theorems_verified": miles(axioms["theorems_verified"]),
        "theorems_ref": miles(len(lean_index["ref_theorems"])),
        "theorems_fault": miles(len(lean_index["fault_theorems"])),
        "theorems_logic": miles(logic_n),
        "theorems_kernel": miles(kernel_n),
        "deep_families": miles(len(families)),
        "native_decide": "0" if not axioms["native_decide_used"] else "sí",
        "sorry": "0" if not axioms["sorry_used"] else "sí",
        "forbidden_axioms": miles(axioms["forbidden_axioms_count"]),
        "axioms_list": ", ".join(axioms["distinct_axioms_used"]),
        "mutation_pos": miles(mutation["positive_suite_cases"]),
        "mutation_neg": miles(mutation["negative_suite_cases"]),
        "bills_scanned": miles(congreso["bills_scanned"]),
        "bills_with_issues": miles(congreso["bills_with_issues"]),
        "bill_issues": miles(congreso["total_issues"]),
        "bill_alerts": miles(bill_alerts),
        "bill_forms": miles(congreso["total_issues"] - bill_alerts),
        "bills_alerted": miles(sum(1 for b in bills if b["alerts"])),
        "bills_from": fecha_corta(min(b["fecha"] for b in bills)),
        "bills_to": fecha_corta(max(b["fecha"] for b in bills)),
        "snapshot_date": fecha_larga(snap_dt.isoformat()),
        "snapshot_short": snap,
        "snapshot_time": snap_dt.strftime("%H:%M"),
        "congreso_date": fecha_larga(scan_dt.isoformat()),
        "congreso_time": scan_dt.strftime("%H:%M"),
        "corpus_mb": f"{manifest['total_bytes'] / 1_000_000:.1f} MB",
        "spij_census": miles(sum(census.values())),
        "lean_version": toolchain.rsplit(":v", 1)[-1],
        "year": str(snap_dt.year),
    }

    payload = {
        "meta": {
            "site": SITE,
            "pilot": summary["pilot_id"],
            "snapshotUtc": manifest["snapshot_utc"],
            "snapshot": snap,
            "congresoScanUtc": congreso["scanned_at_utc"],
            "sources": ["catalog/pilot.json", "data/manifest.json", "data/summary.json", "data/findings.json",
                        "data/finding_theorems.json", "data/deep_read.json", "data/congreso_ci.json",
                        "data/axioms.json", "data/mutation.json", "data/lean_index.json", "data/parsed/*.json"],
            "extractionChecks": cache,
        },
        "stats": K,
        "statusLabels": STATUS,
        "holdTitles": HOLD_TITLES,
        "types": types,
        "ramas": ramas,
        "laws": law_list,
        "cases": [{"n": c["n"], "title": c["title"], "entries": c["entries"]} for c in cases],
        "entries": entries,
        "congreso": {"scannedAtUtc": congreso["scanned_at_utc"], "bills": bills},
    }
    data_str = json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n"

    snap_iso = snap_dt.strftime("%Y-%m-%d")
    congreso_iso = scan_dt.strftime("%Y-%m-%d")

    doc = INDEX.read_text(encoding="utf-8")
    order = [n["id"] for n in manifest["norms"]]
    for name, content in (
        ("jsonld", render_jsonld_home(K, snap_iso)),
        ("sumario", render_sumario(cases)),
        ("case01", render_case01(cases[0], laws)),
        ("cases", render_cases(cases, laws)),
        ("congreso-alerts", render_congreso_alerts(bills)),
        ("congreso-list", render_congreso_list(bills)),
        ("manifest", render_manifest(laws, order)),
        ("holds", render_holds(holds)),
        ("mutation", render_mutation(mutation)),
    ):
        doc = inject(doc, name, content)
    doc = fill_numbers(doc, K)
    mapa_str, refs_str = mapa_build(laws, entries, cases, summary, refs, findings, snap)
    if json.loads(mapa_str)["stats"]["published"] != deep_read["count"] + auto_pub:
        raise SystemExit("mapa.json: marks disagree with published_total")
    mapa_doc = MAPA_HTML.read_text(encoding="utf-8")
    for name, content in (
        ("jsonld-mapa", render_jsonld_mapa(K, snap_iso)),
        ("mapa-cases", render_mapa_cases(cases)),
    ):
        mapa_doc = inject(mapa_doc, name, content)
    mapa_doc = fill_numbers(mapa_doc, K)
    sitemap_str = render_sitemap(snap_iso, congreso_iso)
    llms_str = render_llms_txt(K, cases, bills)
    llms_full_str = render_llms_full_txt(K, cases, deep_read, bills, laws)
    stamps = {
        "styles.css": digest((WEB / "styles.css").read_bytes()),
        "app.js": digest((WEB / "app.js").read_bytes()),
        "theme.js": digest((WEB / "theme.js").read_bytes()),
        "mapa.css": digest((WEB / "mapa.css").read_bytes()),
        "mapa.js": digest((WEB / "mapa.js").read_bytes()),
        "data.json": digest(data_str),
        "mapa.json": digest(mapa_str),
        "mapa-refs.json": digest(refs_str),
    }
    doc = stamp(doc, stamps)
    mapa_doc = stamp(mapa_doc, stamps)
    nf = stamp(NOT_FOUND.read_text(encoding="utf-8"), stamps)
    info = {"entries": len(entries), "holds": Counter(h["rule"] for h in holds.values()), "published": auto_pub,
            "bills": len(bills), "bill_alerts": bill_alerts, "not_found": nf, "mapa": mapa_str,
            "mapa_refs": refs_str, "mapa_html": mapa_doc, "sitemap": sitemap_str,
            "llms": llms_str, "llms_full": llms_full_str}
    return data_str, doc, info


def stamp(doc: str, stamps: dict[str, str]) -> str:
    for name, h in stamps.items():
        doc = re.sub(rf"{re.escape(name)}\?v=[0-9a-f]*", f"{name}?v={h}", doc)
    return doc


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true", help="exit 1 if any generated file in web/ drifted")
    args = ap.parse_args()
    data_str, doc, info = build()
    extra = (
        (MAPA_OUT, info["mapa"]),
        (MAPA_REFS, info["mapa_refs"]),
        (MAPA_HTML, info["mapa_html"]),
        (SITEMAP_OUT, info["sitemap"]),
        (LLMS_OUT, info["llms"]),
        (LLMS_FULL_OUT, info["llms_full"]),
    )
    if args.check:
        drift = []
        if not OUT.exists() or OUT.read_text(encoding="utf-8") != data_str:
            drift.append("web/data.json")
        if INDEX.read_text(encoding="utf-8") != doc:
            drift.append("web/index.html")
        if NOT_FOUND.read_text(encoding="utf-8") != info["not_found"]:
            drift.append("web/404.html")
        for path, want in extra:
            if not path.exists() or path.read_text(encoding="utf-8") != want:
                drift.append(f"web/{path.name}")
        if drift:
            print("drift: " + ", ".join(drift) + " (run python3 py/build_web.py)", file=sys.stderr)
            return 1
        print("web/ is in sync with data/")
        return 0
    OUT.write_text(data_str, encoding="utf-8")
    INDEX.write_text(doc, encoding="utf-8")
    NOT_FOUND.write_text(info["not_found"], encoding="utf-8")
    for path, want in extra:
        path.write_text(want, encoding="utf-8")
    holds = ", ".join(f"{k} {v}" for k, v in sorted(info["holds"].items()))
    print(f"web/data.json: {info['entries']} entries ({info['published']} automatic published; held: {holds})")
    print(f"web/index.html: blocks injected, {info['bills']} bills, {info['bill_alerts']} substantive bill alerts")
    ms = json.loads(info["mapa"])["stats"]
    print(f"web/mapa.json: {ms['laws']} laws, {ms['articles']} articles, {ms['published']} marks, {ms['broken']} broken refs"
          f" ({len(info['mapa']) / 1000:.1f} KB); web/mapa-refs.json: {ms['refsLive']} live refs"
          f" ({len(info['mapa_refs']) / 1000:.1f} KB)")
    print(f"web/sitemap.xml + llms.txt ({len(info['llms'])} B) + llms-full.txt ({len(info['llms_full'])} B)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
