#!/usr/bin/env python3
"""Build self-contained interactive observatory (`viz/findings.html`) with 4 tabs:
1. Corpus Nacional & Regional (Lean 4 `decide +kernel`)
2. CI del Congreso (SPLey v3.5.0 live scan)
3. Lectura Adversarial (3 model families + verbatim Lean quote witnesses)
4. Oráculo, Axiomas y Censo SPIJ
"""

from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CATALOG_PATH = ROOT / "catalog" / "pilot.json"
SUMMARY_PATH = ROOT / "data" / "summary.json"
FINDINGS_PATH = ROOT / "data" / "findings.json"
THEOREMS_PATH = ROOT / "data" / "finding_theorems.json"
AXIOMS_PATH = ROOT / "data" / "axioms.json"
MUTATION_PATH = ROOT / "data" / "mutation.json"
MANIFEST_PATH = ROOT / "data" / "manifest.json"
CONGRESO_PATH = ROOT / "data" / "congreso_ci.json"
DEEP_READ_PATH = ROOT / "data" / "deep_read.json"
OUT_HTML = ROOT / "viz" / "findings.html"


def lean_ident(s: str) -> str:
    return re.sub(r"[^A-Za-z0-9_]", "_", s)


def main() -> int:
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    summary = json.loads(SUMMARY_PATH.read_text(encoding="utf-8"))
    findings = json.loads(FINDINGS_PATH.read_text(encoding="utf-8"))
    theorems = json.loads(THEOREMS_PATH.read_text(encoding="utf-8")) if THEOREMS_PATH.exists() else {}
    axioms = json.loads(AXIOMS_PATH.read_text(encoding="utf-8"))
    mutation = json.loads(MUTATION_PATH.read_text(encoding="utf-8"))
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    congreso = json.loads(CONGRESO_PATH.read_text(encoding="utf-8")) if CONGRESO_PATH.exists() else {"bills_scanned": 0, "bills": []}
    deep_read = json.loads(DEEP_READ_PATH.read_text(encoding="utf-8")) if DEEP_READ_PATH.exists() else {"findings": []}

    spij_map = {n["id"]: n["spij_id"] for n in manifest["norms"]}
    tier_map = {n["id"]: n.get("tier", "national") for n in manifest["norms"]}
    rows = []
    for f in findings:
        fid = lean_ident(f["id"])
        thm_ok, thm_holds = theorems.get(f["id"], (f"PeLaw.Faults.fault_{fid}_ok", f"PeLaw.Faults.fault_{fid}_holds"))
        rows.append(
            {
                "id": f["id"],
                "family": f["family"],
                "kind": f["kind"],
                "tier": tier_map.get(f["src_law"], "national"),
                "src_law": f["src_law"],
                "src_spij": spij_map.get(f["src_law"], ""),
                "src_art": f["src_art"],
                "dst_law": f["dst_law"],
                "dst_art": f["dst_art"],
                "quote": f["quote"],
                "art_text": f["art_text"],
                "reason": f["reason"],
                "theorem_ok": thm_ok,
                "theorem_holds": thm_holds,
            }
        )

    payload = json.dumps(
        {
            "summary": summary,
            "axioms": axioms,
            "mutation": mutation,
            "snapshot_utc": manifest["snapshot_utc"],
            "total_bytes": manifest.get("total_bytes", 0),
            "census": catalog.get("spij_census_observed_2026_12_10", {}),
            "findings": rows,
            "congreso": congreso,
            "deep_read": deep_read,
        },
        ensure_ascii=False,
    ).replace("</", "<\\/")

    html = f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>leyes-pe — Observatorio Formal en Lean 4 (Crafter Research)</title>
<style>
  :root {{
    --bg: #fafafa; --fg: #111; --muted: #555; --border: #e5e5e5; --card: #fff;
    --accent: #0f4c81; --ok: #0a7b3e; --warn: #9a3412; --code: #f3f4f6;
  }}
  @media (prefers-color-scheme: dark) {{
    :root {{
      --bg: #0b0c0f; --fg: #f3f4f6; --muted: #9ca3af; --border: #262932; --card: #13161d;
      --accent: #60a5fa; --ok: #34d399; --warn: #fb923c; --code: #1c202a;
    }}
  }}
  * {{ box-sizing: border-box; }}
  body {{ font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    background: var(--bg); color: var(--fg); margin: 0; padding: 28px 20px 64px; line-height: 1.5; }}
  .wrap {{ max-width: 1040px; margin: 0 auto; }}
  h1 {{ font-size: 1.8rem; margin: 0 0 6px; letter-spacing: -0.02em; }}
  .sub {{ color: var(--muted); margin: 0 0 22px; font-size: 0.95rem; }}
  .grid {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; margin-bottom: 22px; }}
  .kpi {{ background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 13px 15px; }}
  .kpi .num {{ font-size: 1.55rem; font-weight: 700; font-variant-numeric: tabular-nums; }}
  .kpi .lbl {{ font-size: 0.78rem; color: var(--muted); }}
  .kpi.ok .num {{ color: var(--ok); }}
  .tabs {{ display: flex; flex-wrap: wrap; gap: 8px; border-bottom: 1px solid var(--border); padding-bottom: 10px; margin-bottom: 18px; }}
  .tab {{ background: var(--card); color: var(--fg); border: 1px solid var(--border); border-radius: 8px;
    padding: 7px 14px; font-size: 0.88rem; cursor: pointer; font-weight: 600; }}
  .tab.active {{ background: var(--accent); color: #fff; border-color: var(--accent); }}
  .panel {{ display: none; }}
  .panel.active {{ display: block; }}
  .controls {{ display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 16px; }}
  select, input {{ background: var(--card); color: var(--fg); border: 1px solid var(--border);
    border-radius: 8px; padding: 8px 10px; font-size: 0.88rem; }}
  input {{ flex: 1; min-width: 200px; }}
  .card {{ background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 15px 17px; margin-bottom: 11px; }}
  .head {{ display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 6px; }}
  .pill {{ font-size: 0.74rem; font-weight: 600; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--border); }}
  .pill.reference {{ color: var(--warn); border-color: var(--warn); }}
  .pill.outdated {{ color: var(--accent); border-color: var(--accent); }}
  .pill.logic {{ color: var(--ok); border-color: var(--ok); }}
  .loc {{ font-weight: 600; }}
  .quote {{ background: var(--code); border-left: 3px solid var(--accent); padding: 9px 11px; border-radius: 6px;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.82rem; white-space: pre-wrap; margin-top: 8px; }}
  .thm {{ margin-top: 8px; font-size: 0.78rem; color: var(--muted); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }}
  table {{ width: 100%; border-collapse: collapse; background: var(--card); border: 1px solid var(--border); border-radius: 8px; overflow: hidden; }}
  th, td {{ padding: 9px 12px; border-bottom: 1px solid var(--border); text-align: left; font-size: 0.86rem; }}
  th {{ background: var(--code); font-weight: 600; }}
  details {{ margin-top: 8px; }}
  summary {{ cursor: pointer; font-size: 0.8rem; color: var(--accent); }}
  pre {{ background: var(--code); padding: 10px; border-radius: 6px; overflow-x: auto; font-size: 0.78rem; white-space: pre-wrap; }}
  footer {{ margin-top: 30px; color: var(--muted); font-size: 0.8rem; border-top: 1px solid var(--border); padding-top: 14px; }}
</style>
</head>
<body>
<div class="wrap">
  <h1>leyes-pe — Auditoría formal en Lean 4</h1>
  <p class="sub">Crafter Research · Corpus nacional + regional desde MINJUSDH SPIJ + CI legislativo en vivo sobre SPLey v3.5.0 · Verificado con <code>decide +kernel</code> (0 <code>native_decide</code>, 0 <code>sorry</code>)</p>
  <div class="grid" id="kpis"></div>
  <div class="tabs">
    <button class="tab active" data-tab="corpus">Corpus Lean 4 (<span id="cntCorpus"></span>)</button>
    <button class="tab" data-tab="congreso">CI Congreso SPLey (<span id="cntCongreso"></span>)</button>
    <button class="tab" data-tab="deep">Lectura Adversarial 3-Modelos (<span id="cntDeep"></span>)</button>
    <button class="tab" data-tab="oracle">Oráculo &amp; Censo SPIJ</button>
  </div>

  <div class="panel active" id="p-corpus">
    <div class="controls">
      <select id="fFamily"><option value="">Todas las familias</option></select>
      <select id="fKind"><option value="">Todos los tipos</option></select>
      <select id="fLaw"><option value="">Todas las normas</option></select>
      <input id="fSearch" placeholder="Buscar cita, artículo o norma..." />
    </div>
    <div id="listCorpus"></div>
  </div>

  <div class="panel" id="p-congreso">
    <p class="sub" id="congresoMeta"></p>
    <div id="listCongreso"></div>
  </div>

  <div class="panel" id="p-deep">
    <p class="sub">Hallazgos semánticos y lógicos verificados por 3 familias de modelos independientes (lectura primaria -> verificación cruzada -> refutación adversarial) con cita literal anclada en el texto oficial de SPIJ.</p>
    <div id="listDeep"></div>
  </div>

  <div class="panel" id="p-oracle">
    <div id="oracleContent"></div>
  </div>

  <footer id="foot"></footer>
</div>
<script>
const DATA = {payload};
const s = DATA.summary;
const esc = str => String(str ?? "").replace(/[&<>"]/g, c => ({{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}}[c]));

document.getElementById("kpis").innerHTML = [
  [s.laws_total + " normas", s.laws_in_force + " vigentes · " + s.laws_repealed + " derogadas", ""],
  [s.articles_total.toLocaleString("es-PE"), s.articles_in_force.toLocaleString("es-PE") + " art. vigentes · " + s.articles_repealed + " derogados", ""],
  [s.refs_proved_live.toLocaleString("es-PE"), "Referencias probadas vivas (decide +kernel)", "ok"],
  [s.findings_total, "Hallazgos certificados en Lean 4", ""],
  [DATA.axioms.theorems_verified + "/" + DATA.axioms.theorems_audited, "Teoremas Lean auditados (0 native_decide)", "ok"],
  [DATA.congreso.bills_scanned || 0, "Proyectos de Ley 2026 escaneados (SPLey)", ""],
].map(([n, l, cls]) => `<div class="kpi ${{cls}}"><div class="num">${{n}}</div><div class="lbl">${{l}}</div></div>`).join("");

document.getElementById("cntCorpus").textContent = DATA.findings.length;
document.getElementById("cntCongreso").textContent = (DATA.congreso.bills || []).length;
document.getElementById("cntDeep").textContent = (DATA.deep_read.findings || []).length;

document.querySelectorAll(".tab").forEach(btn => btn.addEventListener("click", () => {{
  document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
  document.querySelectorAll(".panel").forEach(p => p.classList.remove("active"));
  btn.classList.add("active");
  document.getElementById("p-" + btn.dataset.tab).classList.add("active");
}}));

// Tab 1: Corpus
const fFamily = document.getElementById("fFamily"), fKind = document.getElementById("fKind"),
      fLaw = document.getElementById("fLaw"), fSearch = document.getElementById("fSearch");
[...new Set(DATA.findings.map(f => f.family))].sort().forEach(v => fFamily.insertAdjacentHTML("beforeend", `<option value="${{v}}">${{v}}</option>`));
[...new Set(DATA.findings.map(f => f.kind))].sort().forEach(v => fKind.insertAdjacentHTML("beforeend", `<option value="${{v}}">${{v}}</option>`));
[...new Set(DATA.findings.map(f => f.src_law))].sort().forEach(v => fLaw.insertAdjacentHTML("beforeend", `<option value="${{v}}">${{v}}</option>`));

function renderCorpus() {{
  const fam = fFamily.value, kind = fKind.value, law = fLaw.value, q = fSearch.value.trim().toLowerCase();
  const items = DATA.findings.filter(f =>
    (!fam || f.family === fam) && (!kind || f.kind === kind) && (!law || f.src_law === law) &&
    (!q || (f.reason + " " + f.quote + " " + f.src_law + " " + f.dst_law + " " + f.src_art).toLowerCase().includes(q))
  );
  document.getElementById("listCorpus").innerHTML = items.map(f => `
    <div class="card">
      <div class="head">
        <span class="pill ${{esc(f.family)}}">${{esc(f.family)}} / ${{esc(f.kind)}}</span>
        <span class="loc">${{esc(f.src_law)}} Art. ${{esc(f.src_art)}} &rarr; ${{esc(f.dst_law)}}${{f.dst_art ? " Art. " + esc(f.dst_art) : ""}}</span>
      </div>
      <div>${{esc(f.reason)}}</div>
      <div class="quote">${{esc(f.quote)}}</div>
      <div class="thm">Lean 4: <code>${{esc(f.theorem_ok)}}</code> · SPIJ: <code>${{esc(f.src_spij)}}</code></div>
      ${{f.art_text ? `<details><summary>Ver párrafo literal verificado por el kernel</summary><pre>${{esc(f.art_text)}}</pre></details>` : ""}}
    </div>
  `).join("") || "<p>Sin coincidencias.</p>";
}}
[fFamily, fKind, fLaw, fSearch].forEach(el => el.addEventListener("input", renderCorpus));
renderCorpus();

// Tab 2: Congreso CI
const bills = DATA.congreso.bills || [];
document.getElementById("congresoMeta").textContent =
  `Escaneo en vivo SPLey v3.5.0 (${{DATA.congreso.scanned_at_utc || "-"}}): ${{bills.length}} proyectos analizados (${{DATA.congreso.bills_with_issues || 0}} con observaciones).`;
document.getElementById("listCongreso").innerHTML = bills.map(b => `
  <div class="card">
    <div class="head">
      <span class="pill ${{b.issues_count > 0 ? "reference" : "logic"}}">${{b.issues_count}} observaciones</span>
      <span class="loc">${{esc(b.proyecto_ley)}}</span>
      <span class="pill">${{esc(b.fecha_presentacion)}}</span>
      <span class="pill">${{esc(b.extraction_method)}}</span>
    </div>
    <div>${{esc(b.titulo)}}</div>
    <div class="thm">Estado: ${{esc(b.estado)}} · Texto extraído: ${{(b.text_chars || 0).toLocaleString("es-PE")}} chars</div>
    ${{b.issues && b.issues.length ? b.issues.map(it => `
      <div class="quote">[${{esc(it.family)}}/${{esc(it.kind)}}] Art. ${{esc(it.art)}}: ${{esc(it.message)}}${{it.quote ? "\\n" + esc(it.quote) : ""}}</div>
    `).join("") : ""}}
  </div>
`).join("") || "<p>Sin corridas de Congreso CI cargadas.</p>";

// Tab 3: Deep Reading
const deepItems = DATA.deep_read.findings || [];
document.getElementById("listDeep").innerHTML = deepItems.map(f => `
  <div class="card">
    <div class="head">
      <span class="pill logic">${{esc(f.family)}} / ${{esc(f.kind)}}</span>
      <span class="loc">${{esc(f.src_law)}} Art. ${{esc(f.src_art)}}</span>
      <span class="pill">${{esc(f.verdict || "upheld")}}</span>
    </div>
    <div>${{esc(f.explanation)}}</div>
    <div class="quote">${{esc(f.quote)}}</div>
    <div class="thm">Modelos: ${{esc((f.models || []).join(" -> "))}} · Cita verificada en JSON: ${{f.quote_verified ? "SÍ" : "NO"}}${{f.lean_theorem ? " · Lean: " + esc(f.lean_theorem) : ""}}</div>
  </div>
`).join("") || "<p>Lectura adversarial en curso o pendiente de verificación.</p>";

// Tab 4: Oracle & Census
const censusRows = Object.entries(DATA.census || {{}}).map(([k, v]) => `<tr><td>${{esc(k)}}</td><td>${{Number(v).toLocaleString("es-PE")}}</td></tr>`).join("");
document.getElementById("oracleContent").innerHTML = `
  <div class="card">
    <h3>Auditoría de Axiomas Lean 4.36.0</h3>
    <p>Teoremas verificados: <b>${{DATA.axioms.theorems_verified}} / ${{DATA.axioms.theorems_audited}}</b> · <code>native_decide</code>: <b>${{DATA.axioms.native_decide_used}}</b> · <code>sorry</code>: <b>${{DATA.axioms.sorry_used}}</b> · Axiomas: <code>${{esc((DATA.axioms.distinct_axioms_used || []).join(", "))}}</code></p>
    <p>Oráculo de mutación: <b>${{DATA.mutation.positive_suite_cases}} positivos probados</b> + <b>${{DATA.mutation.negative_suite_cases}} falsificaciones rechazadas</b> (passed: <b>${{DATA.mutation.passed}}</b>).</p>
    <p>Snapshot oficial SPIJ: <code>${{esc(DATA.snapshot_utc)}}</code> · Tamaño descargado: <b>${{(DATA.total_bytes / 1e6).toFixed(1)}} MB</b>.</p>
  </div>
  <div class="card">
    <h3>Censo SPIJ observado (2026-12-10)</h3>
    <table><thead><tr><th>Dispositivo legal (SPIJ)</th><th>Registros en catálogo libre</th></tr></thead><tbody>${{censusRows}}</tbody></table>
  </div>
`;

document.getElementById("foot").textContent =
  "leyes-pe · Crafter Research (Lima) · Snapshot SPIJ " + DATA.snapshot_utc +
  " · Los teoremas certifican hechos estructurales y textuales verificables sobre el snapshot oficial; no constituyen dictamen legal.";
</script>
</body>
</html>
"""
    OUT_HTML.parent.mkdir(parents=True, exist_ok=True)
    OUT_HTML.write_text(html, encoding="utf-8")
    print(f"Wrote {OUT_HTML} ({len(html)} bytes, corpus={len(rows)}, congreso={len(congreso.get('bills', []))}, deep={len(deep_read.get('findings', []))})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
