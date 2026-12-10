#!/usr/bin/env python3
"""Fetch official Peruvian statutory norms from MINJUSDH SPIJ in parallel with SHA-256 manifest."""

from __future__ import annotations

import hashlib
import json
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CATALOG_PATH = ROOT / "catalog" / "pilot.json"
RAW_DIR = ROOT / "data" / "raw"
MANIFEST_PATH = ROOT / "data" / "manifest.json"
BACK_URL = "https://spijwsii.minjus.gob.pe/spij-ext-back"


def post_json(url: str, payload: dict) -> dict:
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "User-Agent": "leyes-pe/0.2 (Crafter Research)"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8", errors="replace"), strict=False)


def get_raw(url: str, token: str) -> bytes:
    req = urllib.request.Request(
        url,
        headers={
            "Authorization": f"Bearer {token}",
            "User-Agent": "leyes-pe/0.2 (Crafter Research)",
        },
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read()


def fetch_one(norm: dict, token: str, force: bool) -> dict:
    spij_id = norm["spij_id"]
    out_path = RAW_DIR / f"{norm['id']}_{spij_id}.json"
    if out_path.exists() and not force:
        raw = out_path.read_bytes()
        fetched_at = datetime.fromtimestamp(out_path.stat().st_mtime, tz=timezone.utc).isoformat()
        cached = True
    else:
        raw = get_raw(f"{BACK_URL}/api/detallenorma/{spij_id}", token)
        out_path.write_bytes(raw)
        fetched_at = datetime.now(timezone.utc).isoformat()
        cached = False

    data = json.loads(raw.decode("utf-8", errors="replace"), strict=False)
    sha256 = hashlib.sha256(raw).hexdigest()
    text_len = len(data.get("textoCompleto") or "")
    return {
        "id": norm["id"],
        "spij_id": spij_id,
        "tier": norm.get("tier", "national"),
        "region": norm.get("region"),
        "status": norm["status"],
        "repealed_by": norm.get("repealed_by"),
        "codigoNorma": data.get("codigoNorma"),
        "dispositivoLegal": data.get("dispositivoLegal"),
        "fechaPublicacion": data.get("fechaPublicacion"),
        "sector": data.get("sector"),
        "ruta": data.get("ruta"),
        "raw_file": str(out_path.relative_to(ROOT)),
        "bytes": len(raw),
        "texto_html_chars": text_len,
        "sha256": sha256,
        "fetched_at": fetched_at,
        "cached": cached,
    }


def main() -> int:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    force = "--force" in sys.argv

    auth = post_json(f"{BACK_URL}/authenticate", {"usuario": "spijext", "clave": "password", "tipo": 0})
    token = auth["value"]

    order = {n["id"]: i for i, n in enumerate(catalog["norms"])}
    entries = []
    fetched = 0
    cached = 0
    with ThreadPoolExecutor(max_workers=6) as pool:
        futs = {pool.submit(fetch_one, n, token, force): n for n in catalog["norms"]}
        for fut in as_completed(futs):
            entry = fut.result()
            entries.append(entry)
            if entry["cached"]:
                cached += 1
            else:
                fetched += 1

    entries.sort(key=lambda e: order[e["id"]])
    total_bytes = sum(e["bytes"] for e in entries)
    manifest = {
        "pilot_id": catalog["pilot_id"],
        "snapshot_utc": datetime.now(timezone.utc).isoformat(),
        "source": catalog["source"],
        "count": len(entries),
        "total_bytes": total_bytes,
        "norms": entries,
    }
    MANIFEST_PATH.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Manifest ready: {len(entries)} norms (fetched={fetched}, cached={cached}, total={total_bytes/1e6:.1f} MB)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
