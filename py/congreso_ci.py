#!/usr/bin/env python3
"""Live Congreso del Perú SPLey v3.5.0 CI/CD bill linter (`py/congreso_ci.py`).

Fetches recent 2026 Proyectos de Ley from the official Congress SPLey API,
extracts PDF text via `pdftotext` (falling back to `pdftoppm` + local macOS
Apple Vision OCR for scanned bills), and lints every bill against the 85-norm
`leyes-pe` catalog.
"""

from __future__ import annotations

import base64
import json
import subprocess
import sys
import tempfile
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "py"))

from lint import lint_law, parse_plain_text

BASE = "https://api.congreso.gob.pe/spley-portal-service"
OCR_BIN = ROOT / "py" / "ocr_vision"
OUT_PATH = ROOT / "data" / "congreso_ci.json"


def post_json(path: str, body: dict) -> dict:
    req = urllib.request.Request(
        BASE + path,
        data=json.dumps(body).encode("utf-8"),
        headers={"Content-Type": "application/json", "User-Agent": "leyes-pe-ci/0.2"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode("utf-8", errors="replace"))


def get_json(path: str) -> dict:
    req = urllib.request.Request(BASE + path, headers={"User-Agent": "leyes-pe-ci/0.2"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode("utf-8", errors="replace"))


def aes_param(val: str) -> str:
    key_hex = b"ProdALg5ZrAsxBMD".hex()
    p = subprocess.run(
        ["openssl", "enc", "-aes-128-ecb", "-K", key_hex, "-nosalt"],
        input=val.encode("utf-8"),
        capture_output=True,
        check=True,
    )
    return base64.urlsafe_b64encode(p.stdout).decode("ascii").rstrip("=")


def extract_pdf_text(pdf_bytes: bytes, max_ocr_pages: int = 8) -> tuple[str, str]:
    """Try native pdftotext first; fall back to pdftoppm + macOS Vision OCR for scanned bills."""
    native = subprocess.run(["pdftotext", "-", "-"], input=pdf_bytes, capture_output=True).stdout.decode(
        "utf-8", errors="replace"
    )
    if len(native.strip()) >= 250:
        return native, "pdftotext"

    if not OCR_BIN.exists():
        return native, "pdftotext_empty"

    with tempfile.TemporaryDirectory() as td:
        td_path = Path(td)
        pdf_path = td_path / "bill.pdf"
        pdf_path.write_bytes(pdf_bytes)
        subprocess.run(
            ["pdftoppm", "-png", "-r", "150", "-f", "1", "-l", str(max_ocr_pages), str(pdf_path), str(td_path / "page")],
            capture_output=True,
            check=False,
        )
        imgs = sorted(td_path.glob("page-*.png"))
        if not imgs:
            return native, "ocr_no_pages"
        ocr = subprocess.run(
            [str(OCR_BIN), *[str(p) for p in imgs]],
            capture_output=True,
            text=True,
            check=False,
        )
        return ocr.stdout, f"vision_ocr_{len(imgs)}p"


def pick_bill_file(exp_data: dict) -> dict | None:
    """Choose the primary bill PDF from `seguimientos[].archivos[]`."""
    candidates = []
    for seg in exp_data.get("seguimientos") or []:
        for a in seg.get("archivos") or []:
            if a.get("proyectoArchivoId"):
                candidates.append(a)
    if not candidates:
        return None
    # Prefer the bill text itself over pure "OFICIO" cover letters when multiple exist
    non_oficio = [a for a in candidates if "OFICIO" not in (a.get("nombreArchivo") or "").upper()]
    return (non_oficio or candidates)[-1]


def scan_bills(limit_2026: int = 7, limit_2021: int = 12) -> dict:
    queue: list[dict] = []
    for per, limit in [(2026, limit_2026), (2021, limit_2021)]:
        res = post_json("/proyecto-ley/lista-con-filtro", {"perParId": per, "rowStart": 0, "pageSize": limit})
        for p in (res.get("data") or {}).get("proyectos") or []:
            queue.append(p)

    results = []
    for p in queue:
        per = p["perParId"]
        num = p["pleyNum"]
        code = p.get("proyectoLey") or f"{num}/{per}"
        titulo = (p.get("titulo") or "").strip()
        fec = str(p.get("fecPresentacion") or "")[:10]
        estado = p.get("desEstado") or ""
        try:
            exp = get_json(f"/expediente/{aes_param(str(per))}/{aes_param(str(num))}")
            data = exp.get("data") or {}
            gen = data.get("general") or {}
            sumilla = (gen.get("sumilla") or "").strip()
            file_rec = pick_bill_file(data)
            text = f"{titulo}\n{sumilla}\n"
            method = "metadata_only"
            pdf_bytes_len = 0
            if file_rec:
                aid = file_rec["proyectoArchivoId"]
                aid_b64 = base64.b64encode(str(aid).encode()).decode()
                pdf_bytes = urllib.request.urlopen(f"{BASE}/archivo/{aid_b64}/pdf", timeout=35).read()
                pdf_bytes_len = len(pdf_bytes)
                extracted, method = extract_pdf_text(pdf_bytes)
                if len(extracted.strip()) > 100:
                    text = extracted

            law_doc = parse_plain_text(text, code)
            lint_res = lint_law(law_doc)
            # Filter noisy internal-ref missingArt on OCR'd preamble bills unless it's a cross-law ref or stale agency or repealed law
            high_signal_issues = [
                it
                for it in lint_res["issues"]
                if not (
                    it["kind"] in ("missingArt", "skippedArt", "unbalancedDelims")
                    and code in it["message"]
                    and method.startswith("vision_ocr")
                )
            ]
            # Keep ALL cross-law refs, repealed laws, repealed articles, stale agencies, and clean native checks
            entry = {
                "proyecto_ley": code,
                "per_par_id": per,
                "pley_num": num,
                "fecha_presentacion": fec,
                "estado": estado,
                "titulo": titulo[:240],
                "extraction_method": method,
                "pdf_bytes": pdf_bytes_len,
                "text_chars": len(text),
                "articles_scanned": lint_res["articles_scanned"],
                "issues_count": len(high_signal_issues),
                "issues": high_signal_issues,
            }
            results.append(entry)
            print(
                f"[CI] {code:20s} {fec:10s} {method:15s} chars={len(text):6d} issues={len(high_signal_issues)}"
            )
            for it in high_signal_issues[:3]:
                print(f"     -> [{it['family']}/{it['kind']}] Art.{it['art']}: {it['message']}")
        except Exception as e:
            print(f"[CI] {code:20s} ERROR: {e}")

    report = {
        "scanned_at_utc": datetime.now(timezone.utc).isoformat(),
        "spley_api": BASE,
        "bills_scanned": len(results),
        "bills_with_issues": sum(1 for r in results if r["issues_count"] > 0),
        "total_issues": sum(r["issues_count"] for r in results),
        "bills": results,
    }
    OUT_PATH.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(
        f"Congreso CI complete: scanned={report['bills_scanned']}, "
        f"bills_with_issues={report['bills_with_issues']}, total_issues={report['total_issues']}"
    )
    return report


if __name__ == "__main__":
    scan_bills()
