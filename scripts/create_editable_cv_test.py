from __future__ import annotations

import sys
import tempfile
import unittest
from dataclasses import replace
from pathlib import Path
from xml.etree import ElementTree
from zipfile import ZipFile

from docx import Document
from docx.oxml.ns import qn
from docx.shared import Mm, Pt
import pdfplumber
from pypdf import PdfReader

sys.path.insert(0, str(Path(__file__).resolve().parent))

from create_editable_cv import build_cv, build_pdf, contact_rows
from full_stack_cv_content import (
    CV_DATA,
    FORBIDDEN_PUBLIC_TERMS,
    GDPR_CONSENT,
    POLISH_CV_DATA,
    WIELKOPOLSKA_CV_DATA,
)


EXPECTED_HEADINGS = [
    "Professional experience",
    "Skills",
    "Projects",
    "Education",
    "Additional information",
]
PROJECT_TITLES = ["MIBSI Cluster Bridge"]


class EditableCvBuilderTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls._temp_dir = tempfile.TemporaryDirectory()
        cls.output_path = Path(cls._temp_dir.name) / "cv.docx"
        build_cv(cls.output_path)
        cls.document = Document(cls.output_path)
        body_text = [paragraph.text.strip() for paragraph in cls.document.paragraphs]
        table_text = [
            paragraph.text
            for table in cls.document.tables
            for row in table.rows
            for cell in row.cells
            for paragraph in cell.paragraphs
        ]
        cls.text = "\n".join(table_text + body_text)

    @classmethod
    def tearDownClass(cls) -> None:
        cls._temp_dir.cleanup()

    def test_has_no_about_me_section(self) -> None:
        self.assertNotIn("About me", self.text)
        self.assertNotIn("Based in Poznań", self.text)

    def test_text_follows_unslop_punctuation_rules(self) -> None:
        visible = CV_DATA.visible_text()
        self.assertNotIn("\u2014", visible)  # no em dashes
        for curly in ("\u2018", "\u201c", "\u201d"):
            self.assertNotIn(curly, visible)

    def test_builds_a4_document_with_compact_one_page_margins(self) -> None:
        section = self.document.sections[0]

        self.assertAlmostEqual(section.page_width, Mm(210), delta=Pt(0.1))
        self.assertAlmostEqual(section.page_height, Mm(297), delta=Pt(0.1))
        self.assertAlmostEqual(section.top_margin, Mm(11), delta=Pt(0.1))
        self.assertAlmostEqual(section.bottom_margin, Mm(10), delta=Pt(0.1))
        self.assertAlmostEqual(section.left_margin, Mm(12.7), delta=Pt(0.1))
        self.assertAlmostEqual(section.right_margin, Mm(12.7), delta=Pt(0.1))

    def test_preserves_section_order_and_visible_content(self) -> None:
        headings = [
            paragraph.text.strip()
            for paragraph in self.document.paragraphs
            if paragraph.style.name == "Heading 1"
        ]

        self.assertEqual(
            headings,
            EXPECTED_HEADINGS,
        )

        expected_fragments = [
            "Tomasz Zielinski",
            "Full-Stack Developer",
            "corashina.github.io",
            "corashina@gmail.com",
            "+48 791 748 226",
            "Professional experience",
            "Xelto  \N{MIDDLE DOT}  Warsaw, Poland\tNov 2020 – Aug 2026",
            "Approval workflows",
            "Xelcode",
            "Skills",
            "Projects",
            *PROJECT_TITLES,
            "Education",
            "University of Southampton",
            "2017–2020",
            "Additional information",
            "English (C1)",
            "Polish (native)",
            "Spanish (basic)",
        ]

        positions = [self.text.index(fragment) for fragment in expected_fragments]
        self.assertEqual(positions, sorted(positions))

        for obsolete_contact in (
            "www.zielin.ski",
            "contact@zielin.ski",
            "07519554924",
        ):
            self.assertNotIn(obsolete_contact, self.text)

    def test_uses_named_styles_and_editable_word_structures(self) -> None:
        required_styles = {
            "CV Title",
            "CV Role",
            "CV Entry Title",
            "CV Position",
            "CV Meta",
            "CV Description",
            "CV Bullet",
        }
        style_names = {style.name for style in self.document.styles}
        self.assertTrue(required_styles.issubset(style_names))

        with ZipFile(self.output_path) as archive:
            document_xml = archive.read("word/document.xml")
            relationships_xml = archive.read("word/_rels/document.xml.rels")

        self.assertIn(b'w:val="right"', document_xml)
        self.assertIn(b"<w:numPr>", document_xml)
        self.assertIn(b"<w:hyperlink", document_xml)
        self.assertEqual(len(self.document.tables), 2)
        for table in self.document.tables:
            self.assertEqual(len(table.rows), 1)
            self.assertEqual(len(table.columns), 2)
        self.assertNotIn(b"<w:txbxContent", document_xml)
        self.assertIn(b"relationships/hyperlink", relationships_xml)

    def test_uses_compact_one_page_font_roles(self) -> None:
        expected_styles = {
            "CV Title": ("Times New Roman", 26.0),
            "Heading 1": ("Calibri", 11.0),
            "CV Contact": ("Calibri", 9.0),
            "CV Role": ("Calibri", 11.0),
            "CV Entry Title": ("Calibri", 10.5),
            "CV Position": ("Calibri", 9.5),
            "CV Meta": ("Calibri", 9.0),
            "CV Description": ("Calibri", 9.0),
            "CV Bullet": ("Calibri", 9.0),
            "CV Skill": ("Calibri", 9.0),
        }

        for style_name, (font_name, font_size) in expected_styles.items():
            style = self.document.styles[style_name]
            self.assertEqual(style.font.name, font_name)
            self.assertAlmostEqual(style.font.size.pt, font_size, delta=0.01)

    def test_uses_compact_body_fonts_and_keep_rules(self) -> None:
        for style_name in ("CV Description", "CV Bullet", "CV Skill"):
            style = self.document.styles[style_name]
            self.assertAlmostEqual(style.font.size.pt, 9, delta=0.01)
        heading_style = self.document.styles["Heading 1"]
        # Headings belong to the section below them, so they need more space
        # above than below.
        self.assertGreater(
            heading_style.paragraph_format.space_before.pt,
            2 * heading_style.paragraph_format.space_after.pt,
        )
        for paragraph in self.document.paragraphs:
            if paragraph.style.name == "Heading 1":
                self.assertTrue(paragraph.paragraph_format.keep_with_next)

    def test_has_no_placeholders_or_extraction_artifacts(self) -> None:
        for forbidden in ("TBD", "TODO", "\u200b", "\ufffd"):
            self.assertNotIn(forbidden, self.text)

    def test_full_stack_content_model_contains_approved_current_facts(self) -> None:
        self.assertEqual(CV_DATA.identity.role, "Full-Stack Developer")
        self.assertEqual(CV_DATA.identity.phone, "+48 791 748 226")
        self.assertEqual(CV_DATA.identity.email, "corashina@gmail.com")
        self.assertEqual(CV_DATA.identity.website_text, "corashina.github.io")
        self.assertEqual(CV_DATA.identity.website_url, "https://corashina.github.io/")
        self.assertEqual(CV_DATA.identity.linkedin_url, "https://www.linkedin.com/in/corashina/")
        self.assertEqual(CV_DATA.employment.period, "Nov 2020 – Aug 2026")
        self.assertEqual(
            [(role.title, role.period) for role in CV_DATA.employment.roles],
            [
                ("Full-Stack Developer", "Jan 2024 – Aug 2026"),
                ("Junior Software Developer", "Nov 2020 – Jan 2024"),
            ],
        )
        self.assertEqual(
            [project.title for project in CV_DATA.commercial_projects],
            [
                "XELapps",
                "Document AI / ICR",
                "e-Invoicing / KSeF",
                "Approval workflows",
                "VendorPortal",
                "Xelcode",
            ],
        )
        self.assertEqual(
            [project.title for project in CV_DATA.personal_projects],
            PROJECT_TITLES,
        )
        for project in CV_DATA.personal_projects:
            self.assertTrue(project.url.startswith("https://github.com/corashina/"))
            self.assertIn(project.url_text, project.url)
        self.assertEqual(CV_DATA.education[0].period, "2017–2020")

    def test_public_content_excludes_private_metrics_and_client_names(self) -> None:
        visible = CV_DATA.visible_text()
        for forbidden in FORBIDDEN_PUBLIC_TERMS:
            self.assertNotIn(forbidden.casefold(), visible.casefold())

    def test_docx_links_contact_rows_and_projects(self) -> None:
        with ZipFile(self.output_path) as archive:
            document_xml = archive.read("word/document.xml")
            relationships_xml = archive.read("word/_rels/document.xml.rels")

        self.assertEqual(document_xml.count(b'w:type="page"'), 0)
        relationships = ElementTree.fromstring(relationships_xml)
        external_targets = {
            relationship.attrib["Target"]
            for relationship in relationships
            if relationship.attrib.get("TargetMode") == "External"
        }
        self.assertEqual(
            external_targets,
            {url for _, url in contact_rows(CV_DATA)}
            | {project.url for project in CV_DATA.personal_projects},
        )

    def test_docx_distinguishes_company_from_role(self) -> None:
        company_paragraph = next(
            paragraph for paragraph in self.document.paragraphs
            if paragraph.text.startswith("Xelto")
        )
        role_paragraph = next(
            paragraph for paragraph in self.document.paragraphs
            if paragraph.text.startswith("Full-Stack Developer")
        )
        self.assertEqual(company_paragraph.style.name, "CV Entry Title")
        self.assertEqual(role_paragraph.style.name, "CV Position")
        self.assertNotEqual(
            company_paragraph.style.font.color.rgb,
            role_paragraph.style.font.color.rgb,
        )
        self.assertGreater(
            company_paragraph.style.font.size.pt,
            role_paragraph.style.font.size.pt,
        )

    def test_section_headings_are_bold_caps_with_dividers_between_sections(self) -> None:
        heading = self.document.styles["Heading 1"]
        self.assertTrue(heading.font.bold)
        self.assertTrue(heading.font.all_caps)
        borders = heading.element.pPr.find(qn("w:pBdr"))
        self.assertIsNotNone(borders.find(qn("w:top")))
        self.assertIsNone(borders.find(qn("w:bottom")))
        headings = [p for p in self.document.paragraphs if p.style.name == "Heading 1"]
        first_border = headings[0]._p.pPr.find(qn("w:pBdr")).find(qn("w:top"))
        self.assertEqual(first_border.get(qn("w:val")), "nil")
        for later in headings[1:]:
            self.assertIsNone(later._p.pPr.find(qn("w:pBdr")))
        for heading_paragraph in headings:
            marker = heading_paragraph.runs[0]._r.rPr.find(qn("w:shd"))
            self.assertEqual(marker.get(qn("w:fill")), "000000")
        self.assertNotIn("Selected Projects", self.text)
        # The consent clause lives in the page footer, not the body.
        self.assertNotIn("GDPR", self.text)

    def test_docx_footer_carries_the_general_gdpr_consent(self) -> None:
        footer = self.document.sections[0].footer
        self.assertEqual(
            "\n".join(paragraph.text for paragraph in footer.paragraphs), GDPR_CONSENT
        )
        run = footer.paragraphs[0].runs[0]
        self.assertEqual(run.font.size.pt, 6.5)

    def test_each_role_goes_straight_to_product_bullets_without_a_stack_line(self) -> None:
        texts = [paragraph.text for paragraph in self.document.paragraphs]
        self.assertFalse(any(text.startswith("Stack:") for text in texts))
        for role in CV_DATA.employment.roles:
            index = next(
                index for index, text in enumerate(texts) if text.startswith(role.title)
            )
            first = role.products[0] if role.products else None
            if first:
                self.assertTrue(texts[index + 1].startswith(f"{first.title}."))
            for product in role.products:
                bullet = next(text for text in texts if text.startswith(f"{product.title}."))
                self.assertEqual(bullet, f"{product.title}. {product.description}")

    def test_technologies_are_split_into_two_columns(self) -> None:
        left, right = (
            [paragraph.text for paragraph in cell.paragraphs]
            for cell in self.document.tables[1].rows[0].cells
        )
        expected = [
            f"{label}:\t{', '.join(technologies)}"
            for label, technologies in CV_DATA.technology_groups
        ]
        self.assertEqual(left + right, expected)
        self.assertEqual(len(left), 3)

    def test_heading_levels_get_lighter_as_they_get_smaller(self) -> None:
        def lightness(style_name: str) -> int:
            return sum(self.document.styles[style_name].font.color.rgb)

        levels = ["Heading 1", "CV Entry Title", "CV Position", "CV Meta"]
        self.assertEqual(
            [lightness(name) for name in levels],
            sorted(lightness(name) for name in levels),
        )
        self.assertEqual(len({lightness(name) for name in levels}), len(levels))
        self.assertLessEqual(lightness("Heading 1"), 3 * 0x11)

    def test_docx_separates_project_titles_from_technology_lines(self) -> None:
        paragraphs = self.document.paragraphs
        for title in PROJECT_TITLES:
            index = next(
                index for index, paragraph in enumerate(paragraphs)
                if paragraph.text.startswith(title)
            )
            title_style = paragraphs[index].style
            meta_style = paragraphs[index + 1].style
            self.assertEqual(title_style.name, "CV Entry Title")
            self.assertEqual(meta_style.name, "CV Meta")
            self.assertTrue(title_style.font.bold)
            self.assertFalse(meta_style.font.bold)
            self.assertGreater(title_style.font.size.pt, meta_style.font.size.pt)
            self.assertNotEqual(title_style.font.color.rgb, meta_style.font.color.rgb)

    def test_freelance_work_is_inside_professional_experience(self) -> None:
        texts = [paragraph.text.strip() for paragraph in self.document.paragraphs]
        professional = texts.index("Professional experience")
        technologies = texts.index("Skills")
        freelance = next(
            index for index, text in enumerate(texts)
            if text.startswith("Freelance Web Development")
        )
        self.assertLess(professional, freelance)
        self.assertLess(freelance, technologies)
        self.assertNotIn("Commercial Experience", texts)
        self.assertNotIn("Earlier Experience", texts)

    def test_builds_one_page_full_stack_docx_structure(self) -> None:
        headings = [
            paragraph.text.strip()
            for paragraph in self.document.paragraphs
            if paragraph.style.name == "Heading 1"
        ]
        self.assertEqual(
            headings,
            EXPECTED_HEADINGS,
        )
        with ZipFile(self.output_path) as archive:
            document_xml = archive.read("word/document.xml")
        self.assertEqual(document_xml.count(b'w:type="page"'), 0)
        self.assertIn(b"Full-Stack Developer", document_xml)
        self.assertNotIn(b"Full-Stack Engineer", document_xml)
        self.assertNotIn(b"expected in July 2020", document_xml)

    def test_docx_has_only_approved_contact_rows_and_projects(self) -> None:
        rows = tuple(
            self.document.tables[0].rows[0].cells[1].paragraphs[0].text.splitlines()
        )
        self.assertEqual(
            rows,
            ("corashina.github.io", "corashina@gmail.com", "+48 791 748 226"),
        )
        self.assertNotIn("linkedin", self.text.lower()
        )
        for value in PROJECT_TITLES:
            self.assertIn(value, self.text)
        for obsolete in (
            "tomasz-zielinski.com",
            "tomasz-zielinski-a97999161",
            "Endless City",
            "Flappy-Pixie",
            "Fitmed",
            "Haskell Interpreter",
            "GPU Particles",
            "Sushi-Go",
            "Don't Sleep With The Fishes",
            "Junior Frontend Developer",
        ):
            self.assertNotIn(obsolete, self.text)

    def test_pdf_text_keeps_titles_dates_and_lines_together(self) -> None:
        """CV parsers read the PDF's text, so each visual line must extract as one line."""
        with tempfile.TemporaryDirectory() as temporary_directory:
            output = Path(temporary_directory) / "cv.pdf"
            build_pdf(output)
            lines = [
                " ".join(line.split())
                for line in (PdfReader(output).pages[0].extract_text() or "").splitlines()
            ]
            for role in CV_DATA.employment.roles:
                self.assertIn(f"{role.title} {role.period}", lines)
            self.assertIn(
                f"Xelto \N{MIDDLE DOT} Warsaw, Poland {CV_DATA.employment.period}", lines
            )
            for label, technologies in CV_DATA.technology_groups:
                self.assertIn(f"{label}: {', '.join(technologies)}", lines)
            self.assertTrue(
                any(line.startswith("\N{BULLET} XELapps. Worked on") for line in lines)
            )
            self.assertNotIn("\N{BULLET}", lines)

    def test_builds_one_page_a4_pdf_with_approved_hierarchy_and_links(self) -> None:
        with tempfile.TemporaryDirectory() as temporary_directory:
            output = Path(temporary_directory) / "cv.pdf"
            build_pdf(output)
            reader = PdfReader(output)
            self.assertEqual(len(reader.pages), 1)
            page = reader.pages[0]
            self.assertAlmostEqual(float(page.mediabox.width), 595.28, delta=0.1)
            self.assertAlmostEqual(float(page.mediabox.height), 841.89, delta=0.1)
            text = page.extract_text() or ""
            for heading in EXPECTED_HEADINGS:
                self.assertIn(heading.upper(), text)
            self.assertNotIn("SELECTED PROJECTS", text)
            for removed in (
                "Commercial Experience",
                "Core Technologies",
                "Selected Product Work",
                "Earlier Experience",
                "tomasz-zielinski.com",
                "View project",
            ):
                self.assertNotIn(removed, text)

            annotations = page.get("/Annots", [])
            uris = {
                annotation.get_object().get("/A", {}).get("/URI", "")
                for annotation in annotations
            }
            self.assertEqual(
                uris,
                {url for _, url in contact_rows(CV_DATA)}
                | {project.url for project in CV_DATA.personal_projects},
            )
            for forbidden in FORBIDDEN_PUBLIC_TERMS:
                self.assertNotIn(forbidden.casefold(), text.casefold())

            with pdfplumber.open(output) as pdf:
                rendered_page = pdf.pages[0]
                words = rendered_page.extract_words(extra_attrs=["fontname", "size"])
            self.assertTrue(words)
            consent_words = [word for word in words if word["size"] < 8]
            words = [word for word in words if word["size"] >= 8]
            self.assertEqual(" ".join(word["text"] for word in consent_words), GDPR_CONSENT)
            self.assertTrue(all(word["size"] >= 6.69 for word in consent_words))
            self.assertEqual(len({round(word["top"]) for word in consent_words}), 1)
            self.assertLess(max(word["x1"] for word in consent_words), rendered_page.width - 36)
            left_gap = min(word["x0"] for word in consent_words)
            right_gap = rendered_page.width - max(word["x1"] for word in consent_words)
            self.assertAlmostEqual(left_gap, right_gap, delta=2)
            content_bottom = max(word["bottom"] for word in words)
            self.assertGreater(min(word["top"] for word in consent_words), content_bottom + 12)
            bottom_gap = rendered_page.height - content_bottom
            self.assertGreaterEqual(bottom_gap, 36)
            self.assertLessEqual(bottom_gap, 155)

            lines: dict[float, list[dict]] = {}
            for word in words:
                lines.setdefault(round(word["top"], 1), []).append(word)
            ordered = sorted(lines.items())
            line_texts = [" ".join(word["text"] for word in line) for _, line in ordered]

            # Each section heading sits closer to its own content than to the
            # section above it.
            for heading in EXPECTED_HEADINGS[1:]:
                index = line_texts.index(heading.upper())
                previous_bottom = max(word["bottom"] for word in ordered[index - 1][1])
                heading_top = min(word["top"] for word in ordered[index][1])
                heading_bottom = max(word["bottom"] for word in ordered[index][1])
                next_top = min(word["top"] for word in ordered[index + 1][1])
                self.assertGreater(
                    heading_top - previous_bottom,
                    1.5 * (next_top - heading_bottom),
                    heading,
                )

            # Project titles are larger and bolder than their technology lines.
            for title in PROJECT_TITLES:
                index = next(
                    index for index, line in enumerate(line_texts) if line.startswith(title)
                )
                title_word = ordered[index][1][0]
                meta_word = ordered[index + 1][1][0]
                self.assertIn("Bold", title_word["fontname"])
                self.assertNotIn("Bold", meta_word["fontname"])
                self.assertGreater(title_word["size"], meta_word["size"])

        fonts = set()
        for resource in page["/Resources"]["/Font"].values():
            font = resource.get_object()
            descriptor = font.get("/FontDescriptor")
            if descriptor is None:
                descendants = font.get("/DescendantFonts")
                descriptor = descendants[0].get_object()["/FontDescriptor"] if descendants else None
            self.assertIsNotNone(descriptor, font.get("/BaseFont"))
            descriptor = descriptor.get_object()
            self.assertTrue(
                any(key in descriptor for key in ("/FontFile", "/FontFile2", "/FontFile3")),
                font.get("/BaseFont"),
            )
            fonts.add(str(font.get("/BaseFont")))
        self.assertFalse(any("Helvetica" in name for name in fonts))


class WielkopolskaVariantTest(unittest.TestCase):
    """The Wielkopolska variant adds only the hiring-subsidy wording."""

    def test_only_additional_lines_differ_from_the_default(self) -> None:
        from dataclasses import fields

        changed = {
            field.name
            for field in fields(CV_DATA)
            if getattr(CV_DATA, field.name) != getattr(WIELKOPOLSKA_CV_DATA, field.name)
        }
        self.assertEqual(changed, {"additional_lines"})
        self.assertEqual(CV_DATA.additional_lines, ())
        self.assertNotIn("subsid", CV_DATA.visible_text().casefold())

    def test_subsidy_line_states_cap_duration_and_conditions(self) -> None:
        (label, value), = WIELKOPOLSKA_CV_DATA.additional_lines
        self.assertEqual(label, "Hiring subsidy")
        for fragment in (
            "Participant in",
            "Droga do zatrudnienia po węglu",
            "up to PLN 7,000/month",
            "up to 24 months",
            "full-time employment contract",
            "workplace in Wielkopolska",
        ):
            self.assertIn(fragment, value)

    def test_variant_text_follows_unslop_punctuation_rules(self) -> None:
        visible = WIELKOPOLSKA_CV_DATA.visible_text()
        self.assertNotIn("\u2014", visible)
        self.assertNotIn(";", visible)
        for curly in ("\u2018", "\u2019", "\u201c", "\u201d", "\u201e"):
            self.assertNotIn(curly, visible)

    def test_docx_lists_subsidy_after_languages(self) -> None:
        with tempfile.TemporaryDirectory() as temporary_directory:
            output = Path(temporary_directory) / "cv.docx"
            build_cv(output, WIELKOPOLSKA_CV_DATA)
            paragraphs = [paragraph.text for paragraph in Document(output).paragraphs]
        self.assertEqual(paragraphs[-2], "Languages:  " + ", ".join(CV_DATA.languages))
        self.assertTrue(paragraphs[-1].startswith("Hiring subsidy:  Participant in"))
        self.assertFalse(any(text.startswith("Based in") for text in paragraphs))

    def test_pdf_stays_one_page_with_bottom_margin(self) -> None:
        with tempfile.TemporaryDirectory() as temporary_directory:
            output = Path(temporary_directory) / "cv.pdf"
            build_pdf(output, WIELKOPOLSKA_CV_DATA)
            self.assertEqual(len(PdfReader(output).pages), 1)
            with pdfplumber.open(output) as pdf:
                page = pdf.pages[0]
                words = page.extract_words(extra_attrs=["size"])
                text = page.extract_text()
        content = [word for word in words if word["size"] >= 8]
        self.assertGreaterEqual(page.height - max(word["bottom"] for word in content), 36)
        self.assertIn("Art. 6(1)(a) and (b) GDPR", text)
        self.assertIn("Hiring subsidy:", text)
        self.assertIn("Droga do zatrudnienia po węglu", text)
        self.assertNotIn("Based in Poznań", text)
        self.assertNotIn("ABOUT ME", text)


class PolishVariantTest(unittest.TestCase):
    """The Polish CV is the Wielkopolska CV in Polish, linked from the Contact page for visitors who read the site in Polish."""

    def test_keeps_contact_details_and_layout_data(self) -> None:
        self.assertEqual(POLISH_CV_DATA.identity.name, "Tomasz Zieliński")
        self.assertEqual(
            replace(POLISH_CV_DATA.identity, name=CV_DATA.identity.name), CV_DATA.identity
        )
        self.assertEqual(
            [technologies for _, technologies in POLISH_CV_DATA.technology_groups],
            [technologies for _, technologies in CV_DATA.technology_groups],
        )
        self.assertEqual(
            [(product.period, product.tools) for product in POLISH_CV_DATA.commercial_projects],
            [(product.period, product.tools) for product in CV_DATA.commercial_projects],
        )
        self.assertEqual(len(POLISH_CV_DATA.additional_lines), 1)

    def test_text_is_polish_and_has_no_english_labels_left(self) -> None:
        visible = POLISH_CV_DATA.visible_text()
        for fragment in ("Wyrażam zgodę", "RODO", "Politechnika Poznańska"):
            self.assertIn(fragment, visible)
        for english in ("Worked on", "Hiring subsidy", "Based in", "I consent"):
            self.assertNotIn(english, visible)

    def test_experience_uses_noun_phrases_not_first_person(self) -> None:
        visible = POLISH_CV_DATA.visible_text()
        for verb in ("Pracowałem", "Współpracowałem", "Współtworzyłem", "Stworzyłem", "Połączyłem"):
            self.assertNotIn(verb, visible)
        self.assertIn("Bezpośrednia współpraca z Pernod Ricard", visible)

    def test_keeps_product_names_in_english(self) -> None:
        self.assertEqual(
            [product.title for product in POLISH_CV_DATA.commercial_projects],
            [product.title for product in CV_DATA.commercial_projects],
        )

    def test_text_follows_unslop_punctuation_rules(self) -> None:
        visible = POLISH_CV_DATA.visible_text()
        self.assertNotIn("\u2014", visible)
        self.assertNotIn(";", visible)
        for curly in ("\u2018", "\u2019", "\u201c", "\u201d", "\u201e"):
            self.assertNotIn(curly, visible)

    def test_docx_uses_polish_headings(self) -> None:
        with tempfile.TemporaryDirectory() as temporary_directory:
            output = Path(temporary_directory) / "cv.docx"
            build_cv(output, POLISH_CV_DATA)
            document = Document(output)
        text = "\n".join(paragraph.text for paragraph in document.paragraphs)
        for heading in ("Doświadczenie zawodowe", "Wykształcenie", "Informacje dodatkowe"):
            self.assertIn(heading.upper(), text.upper())
        self.assertNotIn("O MNIE", text.upper())
        self.assertNotIn("Mieszkam w Poznaniu", text)
        self.assertIn("Języki:  angielski (C1)", text)
        self.assertEqual(document.core_properties.author, "Tomasz Zieliński")

    def test_pdf_stays_one_page_with_bottom_margin(self) -> None:
        with tempfile.TemporaryDirectory() as temporary_directory:
            output = Path(temporary_directory) / "cv.pdf"
            build_pdf(output, POLISH_CV_DATA)
            self.assertEqual(len(PdfReader(output).pages), 1)
            with pdfplumber.open(output) as pdf:
                page = pdf.pages[0]
                words = page.extract_words(extra_attrs=["size"])
                text = page.extract_text()
        content = [word for word in words if word["size"] >= 8]
        self.assertGreaterEqual(page.height - max(word["bottom"] for word in content), 36)
        self.assertIn("DOŚWIADCZENIE ZAWODOWE", text)
        self.assertNotIn("O MNIE", text)
        self.assertIn("Zieliński", text)


class PdfFillsPageTest(unittest.TestCase):
    """Without an About me section the gaps grow so the content still reaches the page bottom."""

    def test_every_variant_ends_its_content_at_the_same_height(self) -> None:
        bottoms = []
        for data in (CV_DATA, WIELKOPOLSKA_CV_DATA, POLISH_CV_DATA):
            with tempfile.TemporaryDirectory() as temporary_directory:
                output = Path(temporary_directory) / "cv.pdf"
                build_pdf(output, data)
                self.assertEqual(len(PdfReader(output).pages), 1)
                with pdfplumber.open(output) as pdf:
                    page = pdf.pages[0]
                    words = page.extract_words(extra_attrs=["size"])
            content = [word for word in words if word["size"] >= 8]
            bottoms.append(page.height - max(word["bottom"] for word in content))
        for bottom in bottoms:
            self.assertGreaterEqual(bottom, 36)
            self.assertLessEqual(bottom, 60)
        self.assertLessEqual(max(bottoms) - min(bottoms), 6)


if __name__ == "__main__":
    unittest.main(verbosity=2)
