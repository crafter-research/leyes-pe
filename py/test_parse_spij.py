#!/usr/bin/env python3
"""Regression tests for article-heading recognition in py/parse_spij.py (no SPIJ corpus needed)."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "py"))
import parse_spij as ps  # noqa: E402


class RomanHeadingTests(unittest.TestCase):
    def test_lowercase_l_is_read_as_roman_i(self) -> None:
        """SPIJ H682695 (Código Procesal Penal) prints Título Preliminar VI-VIII as `Vl`, `Vll`, `Vlll`."""
        cases = {
            "Artículo Vl. Legalidad de las medidas limitativas de derechos.- Las medidas": "TP-VI",
            "Artículo Vll. Vigencia e interpretación de la Ley procesal penal:": "TP-VII",
            "Artículo Vlll. Legitimidad de la prueba:": "TP-VIII",
        }
        for heading, expected in cases.items():
            with self.subTest(heading=heading):
                self.assertEqual(ps.heading_num(heading), expected)

    def test_well_formed_roman_headings_are_unchanged(self) -> None:
        cases = {
            "Artículo I. Justicia Penal.-": "TP-I",
            "Artículo V. Competencia judicial.-": "TP-V",
            "Artículo IX. Derecho de Defensa:": "TP-IX",
            "Artículo X. Prevalencia de las normas de este Título.-": "TP-X",
        }
        for heading, expected in cases.items():
            with self.subTest(heading=heading):
                self.assertEqual(ps.heading_num(heading), expected)

    def test_out_of_range_numerals_stay_rejected(self) -> None:
        for heading in ("Artículo XL. Texto", "Artículo L. Texto", "Artículo XXl. Texto", "Artículo Civil. Texto"):
            with self.subTest(heading=heading):
                self.assertIsNone(ps.heading_num(heading))

    def test_arabic_headings_are_unchanged(self) -> None:
        self.assertEqual(ps.heading_num("Artículo 268-A.- Prisión preventiva"), "268-A")
        self.assertEqual(ps.heading_num("Artículo 566 Ejecución de las penas.-"), "566")


# Synthetic SPIJ document shaped like H682695 (Código Procesal Penal, DL-957): the Título
# Preliminar prints arts. VI, VII and VIII as `Vl`, `Vll`, `Vlll`, so a reader that rejects
# them folds all three into TP-V.
CPP_TP_HTML = """
<p>TÍTULO PRELIMINAR</p>
<p>Artículo I. Justicia Penal.- La justicia penal es gratuita.</p>
<p>Artículo II. Principio de legalidad.- Nadie sera sancionado por un hecho no previsto.</p>
<p>Artículo III. Presuncion de inocencia.- Todo imputado es inocente hasta que se pruebe lo contrario.</p>
<p>Artículo IV. Tutela jurisdiccional.- El Estado garantiza la tutela jurisdiccional.</p>
<p>Artículo V. Competencia judicial.- La competencia penal es improrrogable.</p>
<p>Artículo Vl. Legalidad de las medidas limitativas de derechos.- Las medidas requieren autorizacion judicial.</p>
<p>Artículo Vll. Vigencia e interpretacion de la Ley procesal penal:</p>
<p>La ley procesal penal rige desde su entrada en vigencia.</p>
<p>Artículo Vlll. Legitimidad de la prueba:</p>
<p>Solo son admisibles las pruebas obtenidas licitamente.</p>
<p>Artículo IX. Derecho de Defensa:</p>
<p>Nadie puede ser procesado sin defensa.</p>
"""

CPP_NORM = {
    "id": "DL-957",
    "spij_id": "H682695",
    "tier": "national",
    "kind": "DECRETO LEGISLATIVO",
    "number": "957",
    "short_name": "Código Procesal Penal",
    "status": "inForce",
}


class ParsedNormTests(unittest.TestCase):
    def parsed(self) -> dict:
        return ps.parse_norm_html(CPP_NORM, {"textoCompleto": CPP_TP_HTML})

    def test_titulo_preliminar_splits_where_spij_types_a_lowercase_l(self) -> None:
        doc = self.parsed()
        nums = [a["num"] for a in doc["articles"]]
        self.assertEqual(nums, [f"TP-{r}" for r in ("I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX")])

    def test_tp_v_ends_before_tp_vi(self) -> None:
        text = {a["num"]: a["text"] for a in self.parsed()["articles"]}
        self.assertIn("improrrogable", text["TP-V"])
        self.assertNotIn("medidas limitativas", text["TP-V"])
        self.assertNotIn("Vigencia e interpretacion", text["TP-V"])
        self.assertIn("medidas limitativas", text["TP-VI"])
        self.assertIn("Vigencia e interpretacion", text["TP-VII"])
        self.assertIn("Legitimidad de la prueba", text["TP-VIII"])

    def test_tp_ix_is_unchanged(self) -> None:
        text = {a["num"]: a["text"] for a in self.parsed()["articles"]}
        self.assertIn("Artículo IX. Derecho de Defensa:", text["TP-IX"])
        self.assertIn("Nadie puede ser procesado sin defensa.", text["TP-IX"])



if __name__ == "__main__":
    unittest.main()
