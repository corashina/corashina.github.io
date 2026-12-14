from __future__ import annotations

import argparse
import io
from pathlib import Path

from docx import Document
from docx.enum.style import WD_STYLE_TYPE
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK, WD_LINE_SPACING, WD_TAB_ALIGNMENT
from docx.opc.constants import RELATIONSHIP_TYPE as RT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Emu, Mm, Pt, RGBColor
from reportlab.lib.colors import Color, black
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

from full_stack_cv_content import CV_DATA, CV_VARIANTS, CvData, Project, Role


SERIF_FONT = "Times New Roman"
SANS_FONT = "Calibri"
INK = RGBColor(0x11, 0x11, 0x11)
MUTED = RGBColor(0x88, 0x88, 0x88)
SUBTLE = RGBColor(0x44, 0x44, 0x44)
META = RGBColor(0x78, 0x78, 0x78)
# Heading levels darken with importance: section headings are black, entry
# titles slightly lighter, job titles lighter again, technology lines lightest.
ENTRY_TITLE_COLOR = RGBColor(0x1A, 0x1A, 0x1A)
POSITION_COLOR = RGBColor(0x55, 0x55, 0x55)
CONSENT_COLOR = RGBColor(0x66, 0x66, 0x66)
HEADING_LETTER_SPACING = 0.8
# Section heading marker: a small black block left of the heading text.
HEADING_MARKER_SIZE = 8
HEADING_MARKER_RAISE = 1  # half-points
PAGE_WIDTH = Mm(210)
PAGE_HEIGHT = Mm(297)
SIDE_MARGIN = Mm(12.7)
CONTENT_WIDTH = Emu(PAGE_WIDTH - 2 * SIDE_MARGIN)
HEADER_COLUMNS = (Emu(CONTENT_WIDTH - Mm(72)), Mm(72))
# Technologies are laid out in two columns: the first TECHNOLOGY_SPLIT groups
# on the left, the rest on the right. The left column is wider because its
# values are longer.
TECHNOLOGY_SPLIT = 3
TECHNOLOGY_LEFT_SHARE = 0.56
TECHNOLOGY_COLUMNS = (
    Emu(round(CONTENT_WIDTH * TECHNOLOGY_LEFT_SHARE)),
    Emu(CONTENT_WIDTH - round(CONTENT_WIDTH * TECHNOLOGY_LEFT_SHARE)),
)
PDF_MUTED = Color(0.53, 0.53, 0.53)
PDF_SUBTLE = Color(0.27, 0.27, 0.27)
PDF_META = Color(0.47, 0.47, 0.47)
PDF_ENTRY_TITLE_COLOR = Color(0.1, 0.1, 0.1)
PDF_POSITION_COLOR = Color(0.33, 0.33, 0.33)


def _phone_url(phone: str) -> str:
    return "tel:" + "".join(character for character in phone if character in "+0123456789")


def contact_rows(data: CvData) -> tuple[tuple[str, str], ...]:
    identity = data.identity
    return (
        (identity.email, f"mailto:{identity.email}"),
        (identity.website_text, identity.website_url),
        (identity.phone, _phone_url(identity.phone)),
    )


def _set_font(run, name: str, size: float, color: RGBColor, bold: bool = False) -> None:
    run.font.name = name
    run.font.size = Pt(size)
    run.font.color.rgb = color
    run.font.bold = bold
    run._element.get_or_add_rPr().rFonts.set(qn("w:ascii"), name)
    run._element.get_or_add_rPr().rFonts.set(qn("w:hAnsi"), name)


def _set_style_font(style, name: str, size: float, color: RGBColor, bold: bool = False) -> None:
    style.font.name = name
    style.font.size = Pt(size)
    style.font.color.rgb = color
    style.font.bold = bold
    r_pr = style.element.get_or_add_rPr()
    r_pr.rFonts.set(qn("w:ascii"), name)
    r_pr.rFonts.set(qn("w:hAnsi"), name)
    # Built-in styles such as Heading 1 point at theme fonts, which override
    # the explicit font names above.
    for theme_attribute in ("w:asciiTheme", "w:hAnsiTheme", "w:eastAsiaTheme", "w:cstheme"):
        r_pr.rFonts.attrib.pop(qn(theme_attribute), None)


def add_hyperlink(
    paragraph,
    text: str,
    url: str,
    color: str = "888888",
    size: float = 9,
) -> None:
    relationship_id = paragraph.part.relate_to(url, RT.HYPERLINK, is_external=True)
    hyperlink = OxmlElement("w:hyperlink")
    hyperlink.set(qn("r:id"), relationship_id)

    run = OxmlElement("w:r")
    run_properties = OxmlElement("w:rPr")

    fonts = OxmlElement("w:rFonts")
    fonts.set(qn("w:ascii"), SANS_FONT)
    fonts.set(qn("w:hAnsi"), SANS_FONT)
    run_properties.append(fonts)

    size_element = OxmlElement("w:sz")
    size_element.set(qn("w:val"), str(int(round(size * 2))))
    run_properties.append(size_element)

    run_color = OxmlElement("w:color")
    run_color.set(qn("w:val"), color)
    run_properties.append(run_color)

    underline = OxmlElement("w:u")
    underline.set(qn("w:val"), "none")
    run_properties.append(underline)

    run.append(run_properties)
    text_element = OxmlElement("w:t")
    text_element.text = text
    run.append(text_element)
    hyperlink.append(run)
    paragraph._p.append(hyperlink)


def _add_right_tab(paragraph) -> None:
    paragraph.paragraph_format.tab_stops.add_tab_stop(CONTENT_WIDTH, WD_TAB_ALIGNMENT.RIGHT)



def add_title_date(
    document: Document,
    title: str,
    date: str,
    *,
    style: str = "CV Entry Title",
    suffix: str = "",
):
    paragraph = document.add_paragraph(style=style)
    paragraph.paragraph_format.keep_with_next = True
    _add_right_tab(paragraph)
    paragraph.add_run(title)
    if suffix:
        suffix_run = paragraph.add_run(suffix)
        suffix_run.font.bold = False
        suffix_run.font.size = Pt(9)
        suffix_run.font.color.rgb = META
    paragraph.add_run("\t")
    date_run = paragraph.add_run(date)
    _set_font(date_run, SANS_FONT, 9, MUTED)
    return paragraph


def _add_meta(document: Document, text: str, url: str = "", url_text: str = ""):
    paragraph = document.add_paragraph(style="CV Meta")
    paragraph.paragraph_format.keep_with_next = True
    paragraph.add_run(text)
    if url and url_text:
        paragraph.add_run("  \N{MIDDLE DOT}  ")
        add_hyperlink(paragraph, url_text, url, color="787878", size=9)
    return paragraph


def _add_description(
    document: Document,
    text: str,
    *,
    before: float = 0,
    after: float | None = None,
):
    paragraph = document.add_paragraph(style="CV Description")
    paragraph.paragraph_format.space_before = Pt(before)
    if after is not None:
        paragraph.paragraph_format.space_after = Pt(after)
    paragraph.add_run(text)
    return paragraph


def _add_labeled_line(document: Document, label: str, value: str, *, after: float) -> None:
    paragraph = document.add_paragraph(style="CV Skill")
    paragraph.paragraph_format.space_after = Pt(after)
    label_run = paragraph.add_run(label)
    _set_font(label_run, SANS_FONT, 9, INK, bold=True)
    value_run = paragraph.add_run(value)
    _set_font(value_run, SANS_FONT, 9, INK)


def _next_numbering_id(numbering, element_name: str, attribute_name: str) -> int:
    values = []
    for element in numbering.findall(qn(element_name)):
        raw_value = element.get(qn(attribute_name))
        if raw_value is not None:
            values.append(int(raw_value))
    return max(values, default=0) + 1


def _create_bullet_numbering(document: Document) -> int:
    numbering = document.part.numbering_part.element
    abstract_id = _next_numbering_id(numbering, "w:abstractNum", "w:abstractNumId")
    number_id = _next_numbering_id(numbering, "w:num", "w:numId")

    abstract = OxmlElement("w:abstractNum")
    abstract.set(qn("w:abstractNumId"), str(abstract_id))

    multi_level_type = OxmlElement("w:multiLevelType")
    multi_level_type.set(qn("w:val"), "singleLevel")
    abstract.append(multi_level_type)

    level = OxmlElement("w:lvl")
    level.set(qn("w:ilvl"), "0")
    start = OxmlElement("w:start")
    start.set(qn("w:val"), "1")
    level.append(start)
    number_format = OxmlElement("w:numFmt")
    number_format.set(qn("w:val"), "bullet")
    level.append(number_format)
    level_text = OxmlElement("w:lvlText")
    level_text.set(qn("w:val"), "•")
    level.append(level_text)
    justification = OxmlElement("w:lvlJc")
    justification.set(qn("w:val"), "left")
    level.append(justification)

    paragraph_properties = OxmlElement("w:pPr")
    tabs = OxmlElement("w:tabs")
    tab = OxmlElement("w:tab")
    tab.set(qn("w:val"), "num")
    tab.set(qn("w:pos"), "220")
    tabs.append(tab)
    paragraph_properties.append(tabs)
    indent = OxmlElement("w:ind")
    indent.set(qn("w:left"), "220")
    indent.set(qn("w:hanging"), "140")
    paragraph_properties.append(indent)
    level.append(paragraph_properties)

    run_properties = OxmlElement("w:rPr")
    fonts = OxmlElement("w:rFonts")
    fonts.set(qn("w:ascii"), SANS_FONT)
    fonts.set(qn("w:hAnsi"), SANS_FONT)
    run_properties.append(fonts)
    level.append(run_properties)
    abstract.append(level)
    numbering.append(abstract)

    number = OxmlElement("w:num")
    number.set(qn("w:numId"), str(number_id))
    abstract_reference = OxmlElement("w:abstractNumId")
    abstract_reference.set(qn("w:val"), str(abstract_id))
    number.append(abstract_reference)
    numbering.append(number)
    return number_id


def _add_bullet(document: Document, text: str, number_id: int):
    paragraph = document.add_paragraph(style="CV Bullet")
    paragraph_properties = paragraph._p.get_or_add_pPr()
    numbering_properties = OxmlElement("w:numPr")
    level = OxmlElement("w:ilvl")
    level.set(qn("w:val"), "0")
    numbering_properties.append(level)
    number = OxmlElement("w:numId")
    number.set(qn("w:val"), str(number_id))
    numbering_properties.append(number)
    paragraph_properties.append(numbering_properties)
    if text:
        paragraph.add_run(text)
    return paragraph


def _add_style(document: Document, name: str):
    styles = document.styles
    if name in styles:
        return styles[name]
    return styles.add_style(name, WD_STYLE_TYPE.PARAGRAPH)


def _set_heading_rule(style) -> None:
    """Letter-space the heading and draw a thin grey divider above it."""
    run_properties = style.element.get_or_add_rPr()
    spacing = OxmlElement("w:spacing")
    spacing.set(qn("w:val"), str(round(HEADING_LETTER_SPACING * 20)))
    run_properties.append(spacing)

    paragraph_properties = style.element.get_or_add_pPr()
    borders = OxmlElement("w:pBdr")
    top = OxmlElement("w:top")
    top.set(qn("w:val"), "single")
    top.set(qn("w:sz"), "4")
    top.set(qn("w:space"), "7")
    top.set(qn("w:color"), "BFBFBF")
    borders.append(top)
    paragraph_properties.append(borders)


def _remove_divider(paragraph) -> None:
    """The first section follows the header directly, so it has no divider."""
    borders = OxmlElement("w:pBdr")
    top = OxmlElement("w:top")
    top.set(qn("w:val"), "nil")
    borders.append(top)
    paragraph._p.get_or_add_pPr().append(borders)


def configure_document(document: Document) -> None:
    section = document.sections[0]
    section.page_width = PAGE_WIDTH
    section.page_height = PAGE_HEIGHT
    section.top_margin = Mm(11)
    section.bottom_margin = Mm(10)
    section.left_margin = SIDE_MARGIN
    section.right_margin = SIDE_MARGIN
    section.header_distance = Mm(5)
    section.footer_distance = Mm(5)

    normal = document.styles["Normal"]
    _set_style_font(normal, SANS_FONT, 9, INK)
    normal.paragraph_format.space_before = Pt(0)
    normal.paragraph_format.space_after = Pt(0)
    normal.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE

    # Section headings sit closer to the content they introduce than to the
    # section above them.
    heading = document.styles["Heading 1"]
    _set_style_font(heading, SANS_FONT, 11, INK, bold=True)
    heading.font.all_caps = True
    _set_heading_rule(heading)
    heading.paragraph_format.space_before = Pt(8)
    heading.paragraph_format.space_after = Pt(3)
    heading.paragraph_format.keep_with_next = True
    heading.paragraph_format.keep_together = True

    title = _add_style(document, "CV Title")
    _set_style_font(title, SERIF_FONT, 26, INK)
    title.paragraph_format.space_before = Pt(0)
    title.paragraph_format.space_after = Pt(0)
    title.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE

    contact = _add_style(document, "CV Contact")
    _set_style_font(contact, SANS_FONT, 9, MUTED)
    contact.paragraph_format.space_before = Pt(0)
    contact.paragraph_format.space_after = Pt(0)
    contact.paragraph_format.line_spacing = Pt(10.5)

    role = _add_style(document, "CV Role")
    _set_style_font(role, SANS_FONT, 11, SUBTLE, bold=True)
    role.paragraph_format.space_before = Pt(2)
    role.paragraph_format.space_after = Pt(0)
    role.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE

    # Company, project, and institution names.
    entry_title = _add_style(document, "CV Entry Title")
    _set_style_font(entry_title, SANS_FONT, 10.5, ENTRY_TITLE_COLOR, bold=True)
    entry_title.paragraph_format.space_before = Pt(5)
    entry_title.paragraph_format.space_after = Pt(0.5)
    entry_title.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE

    # Job titles nested under a company.
    position = _add_style(document, "CV Position")
    _set_style_font(position, SANS_FONT, 9.5, POSITION_COLOR, bold=True)
    position.paragraph_format.space_before = Pt(3)
    position.paragraph_format.space_after = Pt(0.5)
    position.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE

    # Technology lines under an entry title.
    meta = _add_style(document, "CV Meta")
    _set_style_font(meta, SANS_FONT, 9, META)
    meta.paragraph_format.space_before = Pt(0)
    meta.paragraph_format.space_after = Pt(0.5)
    meta.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE

    description = _add_style(document, "CV Description")
    _set_style_font(description, SANS_FONT, 9, INK)
    description.paragraph_format.space_before = Pt(0)
    description.paragraph_format.space_after = Pt(1)
    description.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE
    description.paragraph_format.left_indent = Pt(0)

    skill = _add_style(document, "CV Skill")
    _set_style_font(skill, SANS_FONT, 9, INK)
    skill.paragraph_format.space_before = Pt(0)
    skill.paragraph_format.space_after = Pt(0.5)
    skill.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE

    bullet = _add_style(document, "CV Bullet")
    _set_style_font(bullet, SANS_FONT, 9, INK)
    bullet.paragraph_format.space_before = Pt(0)
    bullet.paragraph_format.space_after = Pt(0.6)
    bullet.paragraph_format.line_spacing_rule = WD_LINE_SPACING.SINGLE



def _set_cell_margins(cell, value: int = 0) -> None:
    cell_properties = cell._tc.get_or_add_tcPr()
    margins = cell_properties.first_child_found_in("w:tcMar")
    if margins is None:
        margins = OxmlElement("w:tcMar")
        cell_properties.append(margins)
    for edge in ("top", "left", "bottom", "right"):
        element = margins.find(qn(f"w:{edge}"))
        if element is None:
            element = OxmlElement(f"w:{edge}")
            margins.append(element)
        element.set(qn("w:w"), str(value))
        element.set(qn("w:type"), "dxa")


def _set_table_geometry(table, widths) -> None:
    column_widths = tuple(int(Emu(width).twips) for width in widths)
    table_properties = table._tbl.tblPr

    table_width = table_properties.first_child_found_in("w:tblW")
    table_width.set(qn("w:type"), "dxa")
    table_width.set(qn("w:w"), str(sum(column_widths)))

    table_indent = table_properties.first_child_found_in("w:tblInd")
    if table_indent is None:
        table_indent = OxmlElement("w:tblInd")
        table_properties.append(table_indent)
    table_indent.set(qn("w:type"), "dxa")
    table_indent.set(qn("w:w"), "0")

    grid = table._tbl.tblGrid
    for column in list(grid):
        grid.remove(column)
    for width in column_widths:
        column = OxmlElement("w:gridCol")
        column.set(qn("w:w"), str(width))
        grid.append(column)



def technology_columns(data: CvData):
    groups = data.technology_groups
    return groups[:TECHNOLOGY_SPLIT], groups[TECHNOLOGY_SPLIT:]


def _add_technology_grid(document: Document, data: CvData) -> None:
    table = document.add_table(rows=1, cols=2)
    table.autofit = False
    _set_table_geometry(table, TECHNOLOGY_COLUMNS)
    for cell, width, groups in zip(table.rows[0].cells, TECHNOLOGY_COLUMNS, technology_columns(data)):
        cell.width = width
        _set_cell_margins(cell)
        label_width = Pt(48)
        for index, (label, technologies) in enumerate(groups):
            paragraph = cell.paragraphs[0] if index == 0 else cell.add_paragraph()
            paragraph.style = "CV Skill"
            paragraph.paragraph_format.left_indent = label_width
            paragraph.paragraph_format.first_line_indent = -label_width
            paragraph.paragraph_format.tab_stops.add_tab_stop(label_width)
            label_run = paragraph.add_run(f"{label}:")
            _set_font(label_run, SANS_FONT, 9, INK, bold=True)
            paragraph.add_run("\t" + ", ".join(technologies))


def _add_header(document: Document, data: CvData) -> None:
    table = document.add_table(rows=1, cols=2)
    table.autofit = False
    left, right = table.rows[0].cells
    left_width, right_width = HEADER_COLUMNS
    left.width = left_width
    right.width = right_width
    _set_table_geometry(table, HEADER_COLUMNS)
    for cell in (left, right):
        _set_cell_margins(cell)
        cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.TOP

    name_paragraph = left.paragraphs[0]
    name_paragraph.style = "CV Title"
    name = name_paragraph.add_run(data.identity.name)
    _set_font(name, SERIF_FONT, 26, INK)

    role_paragraph = left.add_paragraph(style="CV Role")
    role_paragraph.add_run(data.identity.role)

    contact = right.paragraphs[0]
    contact.style = "CV Contact"
    contact.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    if data.identity.location:
        location = contact.add_run(data.identity.location)
        _set_font(location, SANS_FONT, 9, MUTED)
    for index, (text, url) in enumerate(contact_rows(data)):
        if index or data.identity.location:
            line_break = contact.add_run()
            line_break.add_break(WD_BREAK.LINE)
        add_hyperlink(contact, text, url, size=9)


def _add_heading_marker(paragraph) -> None:
    """Put a small black block before the heading text.

    The marker is a shaded space in a smaller font, raised so it lines up with
    the capitals. A left paragraph border would join the divider above it.
    """
    marker = paragraph.add_run(" ")
    marker.font.size = Pt(HEADING_MARKER_SIZE)
    run_properties = marker._r.get_or_add_rPr()
    position = OxmlElement("w:position")
    position.set(qn("w:val"), str(HEADING_MARKER_RAISE))
    run_properties.append(position)
    shading = OxmlElement("w:shd")
    shading.set(qn("w:val"), "clear")
    shading.set(qn("w:color"), "auto")
    shading.set(qn("w:fill"), "000000")
    run_properties.append(shading)
    gap = paragraph.add_run("\u00a0 ")
    gap.font.size = Pt(HEADING_MARKER_SIZE)


def _add_section_heading(document: Document, text: str):
    paragraph = document.add_paragraph(style="Heading 1")
    _add_heading_marker(paragraph)
    paragraph.add_run(text)
    paragraph.paragraph_format.keep_with_next = True
    return paragraph


# Matches PDF_BULLET_GAP and PDF_ROLE_GAP.
DOCX_BULLET_GAP = Pt(3.5)
DOCX_ROLE_GAP = Pt(10)


def _add_product_bullet(document: Document, product: Project, number_id: int):
    paragraph = _add_bullet(document, "", number_id)
    name = paragraph.add_run(f"{product.title}.")
    name.font.bold = True
    paragraph.add_run(f" {product.description}")
    return paragraph


def _add_role(document: Document, role: Role, bullet_number_id: int, last: bool) -> None:
    add_title_date(document, role.title, role.period, style="CV Position")
    paragraphs = [
        _add_product_bullet(document, product, bullet_number_id) for product in role.products
    ]
    # Role-wide lines (not tied to one product) print as plain text, not bullets.
    paragraphs += [_add_description(document, line) for line in role.bullets]
    for paragraph in paragraphs:
        paragraph.paragraph_format.space_after = DOCX_BULLET_GAP
    if paragraphs and not last:
        paragraphs[-1].paragraph_format.space_after = DOCX_ROLE_GAP


def _add_project(document: Document, project: Project) -> None:
    add_title_date(document, project.title, project.period)
    _add_meta(document, project.tools, project.url, project.url_text)
    _add_description(document, project.description)


def _add_consent_footer(document: Document, text: str) -> None:
    footer = document.sections[0].footer
    paragraph = footer.paragraphs[0]
    paragraph.paragraph_format.space_before = Pt(0)
    paragraph.paragraph_format.space_after = Pt(0)
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    _set_font(paragraph.add_run(text), SANS_FONT, 6.5, CONSENT_COLOR)


def build_cv(output_path: Path, data: CvData = CV_DATA) -> Path:
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    document = Document()
    configure_document(document)
    document.core_properties.title = data.labels.docx_title
    document.core_properties.author = data.identity.name
    document.core_properties.subject = data.labels.subject

    bullet_number_id = _create_bullet_numbering(document)
    _add_header(document, data)

    _remove_divider(_add_section_heading(document, data.labels.experience))
    add_title_date(
        document,
        data.employment.company,
        data.employment.period,
        suffix=f"  \N{MIDDLE DOT}  {data.employment.location}" if data.employment.location else "",
    )
    roles = data.employment.roles
    for index, role in enumerate(roles):
        _add_role(document, role, bullet_number_id, last=index == len(roles) - 1)
    if data.employment.client_note:
        _add_description(document, data.employment.client_note)
    if data.earlier_experience:
        freelance_title, freelance_place, freelance_period = (
            part.strip() for part in data.earlier_experience[0].split("|")
        )
        add_title_date(
            document,
            freelance_title,
            freelance_period,
            suffix=f"  \N{MIDDLE DOT}  {freelance_place}",
        )
        _add_description(document, data.earlier_experience[1])

    _add_section_heading(document, data.labels.technologies)
    _add_technology_grid(document, data)

    _add_section_heading(document, data.labels.projects)
    for project in data.personal_projects:
        _add_project(document, project)

    _add_section_heading(document, data.labels.education)
    for education in data.education:
        add_title_date(document, education.institution, education.period)
        _add_description(document, education.qualification)

    _add_section_heading(document, data.labels.additional)
    _add_labeled_line(
        document,
        f"{data.labels.languages}:  ",
        ", ".join(data.languages),
        after=0.5,
    )
    for label, value in data.additional_lines:
        _add_labeled_line(document, f"{label}:  ", value, after=0.5)

    if data.consent:
        _add_consent_footer(document, data.consent)

    document.save(output_path)
    return output_path


PDF_SERIF = "CvTimes"
PDF_SANS = "CvCalibri"
PDF_SANS_BOLD = "CvCalibriBold"
PDF_BODY = 10.2
PDF_LEADING = 13.1
PDF_SECTION = 11
PDF_RULE = Color(0.75, 0.75, 0.75)
PDF_ENTRY = 11.4
PDF_POSITION = 10.4
# Space under an entry title line and under a job title line.
PDF_ENTRY_STEP = 14.2
PDF_POSITION_STEP = 12
PDF_PAGE_WIDTH, PDF_PAGE_HEIGHT = A4
PDF_LEFT = 36
PDF_RIGHT = PDF_PAGE_WIDTH - 36
PDF_WIDTH = PDF_RIGHT - PDF_LEFT
# Space above a section heading is roughly twice the space below it, so each
# heading reads as part of the section that follows.
PDF_SECTION_BEFORE = 24
PDF_DIVIDER_DROP = 4
PDF_SECTION_AFTER = 16
PDF_MARKER_WIDTH = 3.2
PDF_MARKER_HEIGHT = 11
PDF_MARKER_INDENT = 9
PDF_ENTRY_GAP = 8
# The vertical gaps (around section headings, between entries, roles and
# bullets) are scaled so the last line of the CV lands on this baseline and
# the page stays full whatever the content length.
PDF_CONTENT_END = 43.5
PDF_GAP_SCALE_RANGE = (0.8, 1.6)
# The recruitment-consent line sits in the bottom margin, below the content.
# One centred line: 6.7 pt is the largest size at which the Polish clause
# still fits the content width.
PDF_CONSENT_SIZE = 6.7
PDF_CONSENT_BASELINE = 20
PDF_CONSENT_COLOR = Color(0.4, 0.4, 0.4)
PDF_FONT_CANDIDATES = {
    PDF_SERIF: (
        Path(r"C:\Windows\Fonts\times.ttf"),
        Path("/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"),
    ),
    PDF_SANS: (
        Path(r"C:\Windows\Fonts\calibri.ttf"),
        Path("/usr/share/fonts/truetype/crosextra/Carlito-Regular.ttf"),
    ),
    PDF_SANS_BOLD: (
        Path(r"C:\Windows\Fonts\calibrib.ttf"),
        Path("/usr/share/fonts/truetype/crosextra/Carlito-Bold.ttf"),
    ),
}

Segment = tuple[str, str, Color]


def _register_pdf_fonts() -> None:
    registered = set(pdfmetrics.getRegisteredFontNames())
    for name, candidates in PDF_FONT_CANDIDATES.items():
        if name in registered:
            continue
        path = next((candidate for candidate in candidates if candidate.is_file()), None)
        if path is None:
            raise FileNotFoundError(
                f"None of the fonts for {name} were found: "
                + ", ".join(str(candidate) for candidate in candidates)
            )
        pdfmetrics.registerFont(TTFont(name, str(path)))


def _pdf_header(pdf: canvas.Canvas, data: CvData) -> float:
    top = PDF_PAGE_HEIGHT - 50
    pdf.setFillColor(black)
    pdf.setFont(PDF_SERIF, 28)
    pdf.drawString(PDF_LEFT, top, data.identity.name)
    pdf.setFont(PDF_SANS_BOLD, 11)
    pdf.setFillColor(PDF_SUBTLE)
    pdf.drawString(PDF_LEFT, top - 20, data.identity.role)

    pdf.setFont(PDF_SANS, PDF_BODY)
    pdf.setFillColor(PDF_MUTED)
    y = top + 8
    if data.identity.location:
        pdf.drawRightString(PDF_RIGHT, y, data.identity.location)
        y -= 11
    for text, url in contact_rows(data):
        pdf.drawRightString(PDF_RIGHT, y, text)
        width = stringWidth(text, PDF_SANS, PDF_BODY)
        pdf.linkURL(url, (PDF_RIGHT - width, y - 2, PDF_RIGHT, y + 8), relative=0)
        y -= 11
    return min(y, top - 20) - 6


def _pdf_section(
    pdf: canvas.Canvas,
    title: str,
    y: float,
    gap: float,
    *,
    divider: bool = True,
) -> float:
    if divider:
        # Sits in the middle of the gap between the previous section's last
        # line and this heading.
        drop = PDF_DIVIDER_DROP * gap
        pdf.setStrokeColor(PDF_RULE)
        pdf.setLineWidth(0.6)
        pdf.line(PDF_LEFT, y - drop, PDF_RIGHT, y - drop)
    y -= PDF_SECTION_BEFORE * gap
    pdf.setFillColor(black)
    pdf.rect(PDF_LEFT, y - 1.5, PDF_MARKER_WIDTH, PDF_MARKER_HEIGHT, stroke=0, fill=1)
    text = pdf.beginText(PDF_LEFT + PDF_MARKER_INDENT, y)
    text.setFont(PDF_SANS_BOLD, PDF_SECTION)
    text.setCharSpace(HEADING_LETTER_SPACING)
    text.textOut(title.upper())
    # Character spacing persists in the page's text state, so reset it.
    text.setCharSpace(0)
    pdf.drawText(text)
    return y - PDF_SECTION_AFTER * gap


def _wrap_segments(segments: list[Segment], width: float) -> list[list[Segment]]:
    """Greedy word wrap that keeps each word's font and colour."""
    words: list[tuple[str, str, Color, bool]] = []
    for text, font, color in segments:
        leading_space = text[:1].isspace()
        for index, word in enumerate(text.split()):
            words.append((word, font, color, index > 0 or leading_space))

    lines: list[list[Segment]] = []
    line: list[Segment] = []
    line_width = 0.0
    for word, font, color, spaced in words:
        prefix = " " if spaced and line else ""
        piece_width = stringWidth(prefix + word, font, PDF_BODY)
        if line and line_width + piece_width > width:
            lines.append(line)
            line, line_width, prefix = [], 0.0, ""
            piece_width = stringWidth(word, font, PDF_BODY)
        line.append((prefix + word, font, color))
        line_width += piece_width
    if line:
        lines.append(line)
    return lines


def _pdf_pad(text_object, font: str, size: float, gap: float) -> None:
    """Fill a horizontal gap with spaces stretched by character spacing.

    Layout-based text extractors split a line wherever a large empty gap
    appears, so a heading and its date, or a label and its values, ended up in
    different blocks. Real space characters keep them on one line in the text
    while the page looks the same.
    """
    space = stringWidth(" ", font, size)
    count = max(1, round(gap / space))
    text_object.setFont(font, size)
    text_object.setCharSpace((gap - count * space) / count)
    text_object.textOut(" " * count)
    text_object.setCharSpace(0)


def _pdf_line(
    pdf: canvas.Canvas,
    x: float,
    y: float,
    runs: list[tuple[str, str, float, Color]],
    *,
    right: tuple[str, str, float, Color] | None = None,
    lead: tuple[float, tuple[str, str, float, Color]] | None = None,
) -> None:
    """Draw one visual line as a single run of text.

    CV parsers read the text of a PDF, not the page. Drawing a line word by
    word made some extractors put every word on its own line, and a
    right-aligned date drawn on its own could be read away from its title.
    Runs that share a font and colour are merged into one string, and gaps are
    filled with spaces (see _pdf_pad).
    """
    merged: list[list] = []
    for text, font, size, color in runs:
        if merged and merged[-1][1:] == [font, size, color]:
            merged[-1][0] += text
        else:
            merged.append([text, font, size, color])
    if lead is not None:
        lead_x, (text, font, size, color) = lead
        merged.insert(0, [text, font, size, color])
        start = lead_x
    else:
        start = x
    text_object = pdf.beginText(start, y)
    cursor = start
    for index, (text, font, size, color) in enumerate(merged):
        text_object.setFont(font, size)
        text_object.setFillColor(color)
        text_object.textOut(text)
        cursor += stringWidth(text, font, size)
        if lead is not None and index == 0:
            _pdf_pad(text_object, font, size, x - cursor)
            cursor = x
    if right is not None:
        text, font, size, color = right
        date_x = PDF_RIGHT - stringWidth(text, font, size)
        _pdf_pad(text_object, font, size, date_x - cursor)
        text_object.setFillColor(color)
        text_object.textOut(text)
    pdf.drawText(text_object)


def _pdf_rich_text(
    pdf: canvas.Canvas,
    segments: list[Segment],
    x: float,
    y: float,
    width: float,
    *,
    lead: tuple[float, tuple[str, str, float, Color]] | None = None,
) -> float:
    for index, line in enumerate(_wrap_segments(segments, width)):
        _pdf_line(
            pdf,
            x,
            y,
            [(text, font, PDF_BODY, color) for text, font, color in line],
            lead=None if index else lead,
        )
        y -= PDF_LEADING
    return y


def _pdf_text(pdf: canvas.Canvas, text: str, y: float, *, x: float = PDF_LEFT) -> float:
    return _pdf_rich_text(pdf, [(text, PDF_SANS, black)], x, y, PDF_RIGHT - x)


def _pdf_entry_title(
    pdf: canvas.Canvas,
    title: str,
    date: str,
    y: float,
    *,
    suffix: str = "",
) -> float:
    runs = [(title, PDF_SANS_BOLD, PDF_ENTRY, PDF_ENTRY_TITLE_COLOR)]
    if suffix:
        runs.append((suffix, PDF_SANS, PDF_BODY, PDF_META))
    _pdf_line(pdf, PDF_LEFT, y, runs, right=(date, PDF_SANS, PDF_BODY, PDF_MUTED))
    return y - PDF_ENTRY_STEP


def _pdf_position(pdf: canvas.Canvas, title: str, date: str, y: float) -> float:
    _pdf_line(
        pdf,
        PDF_LEFT,
        y,
        [(title, PDF_SANS_BOLD, PDF_POSITION, PDF_POSITION_COLOR)],
        right=(date, PDF_SANS, PDF_BODY, PDF_MUTED),
    )
    return y - PDF_POSITION_STEP


def _pdf_meta(pdf: canvas.Canvas, project: Project, y: float) -> float:
    text = project.tools
    if project.url and project.url_text:
        text += "  \N{MIDDLE DOT}  "
        x = PDF_LEFT + stringWidth(text, PDF_SANS, PDF_BODY)
        text += project.url_text
        width = stringWidth(project.url_text, PDF_SANS, PDF_BODY)
        pdf.linkURL(project.url, (x, y - 2, x + width, y + 8), relative=0)
    _pdf_line(pdf, PDF_LEFT, y, [(text, PDF_SANS, PDF_BODY, PDF_META)])
    return y - PDF_LEADING


def _pdf_labeled_line(pdf: canvas.Canvas, label: str, value: str, y: float) -> float:
    return _pdf_rich_text(
        pdf,
        [(label, PDF_SANS_BOLD, black), (" " + value, PDF_SANS, black)],
        PDF_LEFT,
        y,
        PDF_WIDTH,
    )


def _pdf_consent(pdf: canvas.Canvas, text: str) -> None:
    pdf.setFont(PDF_SANS, PDF_CONSENT_SIZE)
    pdf.setFillColor(PDF_CONSENT_COLOR)
    pdf.drawCentredString(PDF_PAGE_WIDTH / 2, PDF_CONSENT_BASELINE, text)


def _pdf_technology_grid(pdf: canvas.Canvas, data: CvData, y: float) -> float:
    left_width = PDF_WIDTH * TECHNOLOGY_LEFT_SHARE
    widths = (left_width, PDF_WIDTH - left_width)
    bottoms = []
    for column, groups in enumerate(technology_columns(data)):
        x = PDF_LEFT + (left_width if column else 0)
        label_width = max(stringWidth(f"{label}:", PDF_SANS_BOLD, PDF_BODY) for label, _ in groups) + 6
        gutter = 0 if column else 10
        column_y = y
        for label, technologies in groups:
            column_y = _pdf_rich_text(
                pdf,
                [(", ".join(technologies), PDF_SANS, black)],
                x + label_width,
                column_y,
                widths[column] - label_width - gutter,
                lead=(x, (f"{label}: ", PDF_SANS_BOLD, PDF_BODY, black)),
            )
        bottoms.append(column_y)
    return min(bottoms)


# Space under each experience bullet and between roles. The role stack is
# not printed: the Technologies section lists it once, which keeps the
# experience section even.
PDF_BULLET_GAP = 3.5
PDF_ROLE_GAP = 10


def _pdf_bullet(pdf: canvas.Canvas, segments: list[Segment], y: float, gap: float) -> float:
    bullet = (PDF_LEFT + 1, ("\N{BULLET} ", PDF_SANS, PDF_BODY, black))
    return (
        _pdf_rich_text(pdf, segments, PDF_LEFT + 9, y, PDF_WIDTH - 9, lead=bullet)
        - PDF_BULLET_GAP * gap
    )


def _pdf_role(pdf: canvas.Canvas, role: Role, y: float, gap: float) -> float:
    y = _pdf_position(pdf, role.title, role.period, y) - 1
    for product in role.products:
        y = _pdf_bullet(
            pdf,
            [
                (f"{product.title}.", PDF_SANS_BOLD, black),
                (" " + product.description, PDF_SANS, black),
            ],
            y,
            gap,
        )
    # Role-wide lines (not tied to one product) print as plain text, not bullets.
    for line in role.bullets:
        y = _pdf_text(pdf, line, y) - PDF_BULLET_GAP * gap
    return y


def _new_pdf_canvas(target, data: CvData) -> canvas.Canvas:
    pdf = canvas.Canvas(
        target,
        pagesize=A4,
        pageCompression=1,
        initialFontName=PDF_SANS,
        initialFontSize=PDF_BODY,
    )
    pdf.setTitle(data.labels.pdf_title)
    pdf.setAuthor(data.identity.name)
    pdf.setSubject(data.labels.subject)
    pdf.setCreator("scripts/create_editable_cv.py")
    pdf.setKeywords(
        [technology for _, technologies in data.technology_groups for technology in technologies]
    )
    return pdf


def _draw_pdf_page(pdf: canvas.Canvas, data: CvData, gap: float) -> float:
    """Draw the CV with vertical gaps scaled by gap; return the y below the last line."""
    y = _pdf_header(pdf, data)
    y = _pdf_section(pdf, data.labels.experience, y, gap, divider=False)
    y = _pdf_entry_title(
        pdf,
        data.employment.company,
        data.employment.period,
        y,
        suffix=f"  \N{MIDDLE DOT}  {data.employment.location}" if data.employment.location else "",
    )
    for index, role in enumerate(data.employment.roles):
        if index:
            y -= PDF_ROLE_GAP * gap
        y = _pdf_role(pdf, role, y, gap)
    if data.employment.client_note:
        y = _pdf_text(pdf, data.employment.client_note, y - 3 * gap)
    if data.earlier_experience:
        freelance_title, freelance_place, freelance_period = (
            part.strip() for part in data.earlier_experience[0].split("|")
        )
        y = _pdf_entry_title(
            pdf,
            freelance_title,
            freelance_period,
            y - (PDF_ENTRY_GAP - 2) * gap,
            suffix=f"  \N{MIDDLE DOT}  {freelance_place}",
        )
        y = _pdf_text(pdf, data.earlier_experience[1], y)

    y = _pdf_section(pdf, data.labels.technologies, y, gap)
    y = _pdf_technology_grid(pdf, data, y)

    y = _pdf_section(pdf, data.labels.projects, y, gap)
    for index, project in enumerate(data.personal_projects):
        if index:
            y -= PDF_ENTRY_GAP * gap
        y = _pdf_entry_title(pdf, project.title, project.period, y)
        y = _pdf_meta(pdf, project, y)
        y = _pdf_text(pdf, project.description, y)

    y = _pdf_section(pdf, data.labels.education, y, gap)
    for index, education in enumerate(data.education):
        if index:
            y -= PDF_ENTRY_GAP * gap
        y = _pdf_entry_title(pdf, education.institution, education.period, y)
        y = _pdf_text(pdf, education.qualification, y)

    y = _pdf_section(pdf, data.labels.additional, y, gap)
    y = _pdf_labeled_line(pdf, f"{data.labels.languages}:", ", ".join(data.languages), y)
    for label, value in data.additional_lines:
        y = _pdf_labeled_line(pdf, f"{label}:", value, y)

    if data.consent:
        _pdf_consent(pdf, data.consent)
    return y


def pdf_gap_scale(data: CvData) -> float:
    """The largest gap scale that still ends the content at PDF_CONTENT_END."""

    def content_end(gap: float) -> float:
        return _draw_pdf_page(_new_pdf_canvas(io.BytesIO(), data), data, gap)

    low, high = PDF_GAP_SCALE_RANGE
    if content_end(low) < PDF_CONTENT_END:
        return low
    if content_end(high) >= PDF_CONTENT_END:
        return high
    for _ in range(30):
        middle = (low + high) / 2
        if content_end(middle) >= PDF_CONTENT_END:
            low = middle
        else:
            high = middle
    return low


def build_pdf(output_path: Path, data: CvData = CV_DATA) -> Path:
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    _register_pdf_fonts()

    pdf = _new_pdf_canvas(str(output_path), data)
    _draw_pdf_page(pdf, data, pdf_gap_scale(data))
    pdf.showPage()
    pdf.save()
    return output_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Create the editable Tomasz Zielinski CV.")
    parser.add_argument("output", type=Path, help="Destination DOCX path")
    parser.add_argument("--pdf", action="store_true", help="Create a PDF instead of a DOCX")
    parser.add_argument(
        "--variant",
        choices=sorted(CV_VARIANTS),
        default="default",
        help="Content variant; 'wielkopolska' adds the EU hiring-subsidy lines, 'polish' is that CV in Polish",
    )
    arguments = parser.parse_args()
    data = CV_VARIANTS[arguments.variant]
    if arguments.pdf:
        build_pdf(arguments.output, data)
    else:
        build_cv(arguments.output, data)


if __name__ == "__main__":
    main()
