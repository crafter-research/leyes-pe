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


class LetterDesignationTests(unittest.TestCase):
    def test_letter_after_a_space_is_part_of_the_designation(self) -> None:
        """SPIJ prints the designator letter after a space: `401 A.-` in the Código Penal (H1373649),
        `659 F.-` in the Código Civil (H682684) and `647 A.-` in the TUO del Código Procesal Civil."""
        cases = {
            "Artículo 401 A.- En todo caso, los donativos, dádivas o presentes": "401-A",
            "Artículo 659 F.- Inscripción de la hipoteca": "659-F",
            "Artículo 647 A.- Competencia": "647-A",
        }
        for heading, expected in cases.items():
            with self.subTest(heading=heading):
                self.assertEqual(ps.heading_num(heading), expected)

    def test_an_epigraph_is_not_a_designation(self) -> None:
        cases = {
            "Artículo 401. Enriquecimiento ilícito": "401",
            "Artículo 12 Objeto de la Ley": "12",
            "Artículo 5 A la entrada en vigencia": "5",
            "Artículo 401-B.- Los bienes decomisados": "401-B",
        }
        for heading, expected in cases.items():
            with self.subTest(heading=heading):
                self.assertEqual(ps.heading_num(heading), expected)

    def test_a_lowercase_letter_never_mints_a_designator(self) -> None:
        """The heading pattern is case-insensitive; the designator branch must stay uppercase-only."""
        for heading in ("Artículo 12 a.- Objeto de la Ley", "Artículo 401 b.- Texto", "Artículo 659 f.- Hipoteca"):
            with self.subTest(heading=heading):
                num = ps.heading_num(heading)
                self.assertNotIn("-A", num or "")
                self.assertNotIn("-B", num or "")
                self.assertNotIn("-F", num or "")

    def test_a_note_about_a_lettered_article_is_editorial(self) -> None:
        """`(2) Artículo 303-A) modificado por ...` was read as the heading of article 303."""
        note = "(2) Artículo 303-A) modificado por el Artículo 2 de la Ley N° 28950, publicada el 16 enero 2007, cuyo texto es el siguiente:"
        self.assertTrue(ps.EDITORIAL_RE.match(note))
        self.assertTrue(ps.MOD_FOLLOWS_RE.match(note))
        self.assertFalse(ps.EDITORIAL_RE.match("Artículo 303.- Pena de expulsión"))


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

# A numbered SPIJ note that names a lettered article: it is editorial text, never a heading.
NUMBERED_NOTE_HTML = """
<p>TÍTULO PRELIMINAR</p>
<p>Artículo I. Justicia Penal.- La justicia penal es gratuita.</p>
<p>Artículo 302.- Pena de expulsión del país.</p>
<p>El juez puede expulsar al extranjero.</p>
<p>(2) Artículo 303-A) modificado por el Artículo 2 de la Ley N° 28950, publicada el 16 enero 2007, cuyo texto es el siguiente:</p>
<p>Artículo 303.- Requisitos de la expulsión.</p>
<p>Se requiere sentencia firme.</p>
<p>Artículo 304.- Medidas alternativas.</p>
<p>El juez puede sustituir la pena.</p>
<p>Artículo 305 a.- Texto con literal en minuscula.</p>
"""

CP_NORM = {
    "id": "DL-635",
    "spij_id": "H682692",
    "tier": "national",
    "kind": "CODIGO",
    "number": "635",
    "short_name": "Código Penal",
    "status": "inForce",
}


class ParsedNormTests(unittest.TestCase):
    def parsed_cpp(self) -> dict:
        return ps.parse_norm_html(CPP_NORM, {"textoCompleto": CPP_TP_HTML})

    def parsed_note(self) -> dict:
        return ps.parse_norm_html(CP_NORM, {"textoCompleto": NUMBERED_NOTE_HTML})

    def test_titulo_preliminar_splits_where_spij_types_a_lowercase_l(self) -> None:
        doc = self.parsed_cpp()
        nums = [a["num"] for a in doc["articles"]]
        self.assertEqual(nums, [f"TP-{r}" for r in ("I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX")])

    def test_tp_v_ends_before_tp_vi(self) -> None:
        text = {a["num"]: a["text"] for a in self.parsed_cpp()["articles"]}
        self.assertIn("improrrogable", text["TP-V"])
        self.assertNotIn("medidas limitativas", text["TP-V"])
        self.assertNotIn("Vigencia e interpretacion", text["TP-V"])
        self.assertIn("medidas limitativas", text["TP-VI"])
        self.assertIn("Vigencia e interpretacion", text["TP-VII"])
        self.assertIn("Legitimidad de la prueba", text["TP-VIII"])

    def test_tp_ix_is_unchanged(self) -> None:
        text = {a["num"]: a["text"] for a in self.parsed_cpp()["articles"]}
        self.assertIn("Artículo IX. Derecho de Defensa:", text["TP-IX"])
        self.assertIn("Nadie puede ser procesado sin defensa.", text["TP-IX"])

    def test_a_numbered_note_cannot_open_an_article(self) -> None:
        doc = self.parsed_note()
        nums = [a["num"] for a in doc["articles"]]
        self.assertEqual(nums, ["TP-I", "302", "303", "304", "305"])
        self.assertEqual(nums.count("303"), 1)
        self.assertEqual(doc["stats"]["editorial_notes_stripped"], 1)
        headers = {a["num"]: a["header"] for a in doc["articles"]}
        self.assertTrue(headers["303"].startswith("Artículo 303.- Requisitos de la expulsión."))
        self.assertNotIn("28950", "".join(a["text"] for a in doc["articles"]))

    def test_a_lowercase_literal_is_not_a_designator(self) -> None:
        nums = [a["num"] for a in self.parsed_note()["articles"]]
        self.assertEqual(nums.count("305"), 1)
        self.assertNotIn("305-A", nums)


if __name__ == "__main__":
    unittest.main()
