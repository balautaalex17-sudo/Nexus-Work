"""Export the Romanian Nexas Work jury dossier to a polished PDF.

The DOCX remains the editable source. This exporter reads its block order,
styles, tables, images, and deliberate page breaks, then lays them out with
ReportLab. Cover artwork is kept full bleed, while body pages use the same
cream, moss, clay, Georgia, and Calibri design system as the Word edition.
"""

from __future__ import annotations

from io import BytesIO
from pathlib import Path
from xml.sax.saxutils import escape

from docx import Document
from docx.oxml.ns import qn
from docx.table import Table as DocxTable
from docx.text.paragraph import Paragraph as DocxParagraph
from PIL import Image as PILImage
from pypdf import PdfReader, PdfWriter
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import inch
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from reportlab.platypus import (
    BaseDocTemplate,
    Flowable,
    Frame,
    HRFlowable,
    Image,
    KeepTogether,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

import build_technical_spec as source


DOCX_PATH = source.OUTPUT_DOCX
OUTPUT_DIR = source.ROOT / "output" / "pdf"
OUTPUT_PDF = (
    OUTPUT_DIR
    / "Nexas_Work_InfoEducatie_2026_Specificatie_Tehnica_RO_FINAL.pdf"
)
TMP_DIR = source.ROOT / "tmp" / "pdfs" / "jury-spec"

PAGE_WIDTH, PAGE_HEIGHT = A4
LEFT = RIGHT = 0.70 * inch
TOP = 0.79 * inch
BOTTOM = 0.68 * inch
FRAME_WIDTH = PAGE_WIDTH - LEFT - RIGHT
FRAME_HEIGHT = PAGE_HEIGHT - TOP - BOTTOM


def hex_color(value: str) -> colors.HexColor:
    return colors.HexColor(f"#{value}")


CREAM = hex_color(source.CREAM)
SURFACE = hex_color(source.SURFACE)
INK = hex_color(source.INK)
MUTED = hex_color(source.MUTED)
MOSS = hex_color(source.MOSS)
MOSS_DARK = hex_color(source.MOSS_DARK)
MOSS_PALE = hex_color(source.MOSS_PALE)
CLAY = hex_color(source.CLAY)
CLAY_PALE = hex_color(source.CLAY_PALE)
SAND = hex_color(source.SAND)
BORDER = hex_color(source.BORDER)
BLUE = hex_color(source.BLUE)
BLUE_PALE = hex_color(source.BLUE_PALE)
WHITE = colors.white


def register_fonts() -> None:
    pdfmetrics.registerFont(TTFont("Georgia", str(source.FONT_GEORGIA)))
    pdfmetrics.registerFont(TTFont("Georgia-Bold", str(source.FONT_GEORGIA_BOLD)))
    pdfmetrics.registerFont(TTFont("Calibri", str(source.FONT_CALIBRI)))
    pdfmetrics.registerFont(TTFont("Calibri-Bold", str(source.FONT_CALIBRI_BOLD)))
    pdfmetrics.registerFont(TTFont("Calibri-Italic", str(source.FONT_CALIBRI_ITALIC)))
    pdfmetrics.registerFontFamily(
        "Georgia",
        normal="Georgia",
        bold="Georgia-Bold",
        italic="Georgia",
        boldItalic="Georgia-Bold",
    )
    pdfmetrics.registerFontFamily(
        "Calibri",
        normal="Calibri",
        bold="Calibri-Bold",
        italic="Calibri-Italic",
        boldItalic="Calibri-Bold",
    )


def build_styles() -> dict[str, ParagraphStyle]:
    return {
        "body": ParagraphStyle(
            "Body",
            fontName="Calibri",
            fontSize=9.35,
            leading=11.15,
            textColor=INK,
            spaceAfter=4.2,
            splitLongWords=True,
        ),
        "lead": ParagraphStyle(
            "Lead",
            fontName="Calibri",
            fontSize=10.3,
            leading=12.4,
            textColor=MUTED,
            spaceAfter=4.5,
        ),
        "kicker": ParagraphStyle(
            "Kicker",
            fontName="Calibri-Bold",
            fontSize=7.4,
            leading=8.6,
            textColor=CLAY,
            spaceBefore=2,
            spaceAfter=3,
            tracking=0.7,
            keepWithNext=True,
        ),
        "h1": ParagraphStyle(
            "Heading1",
            fontName="Georgia-Bold",
            fontSize=19.2,
            leading=22.2,
            textColor=INK,
            spaceBefore=1,
            spaceAfter=4,
            keepWithNext=True,
        ),
        "h2": ParagraphStyle(
            "Heading2",
            fontName="Georgia-Bold",
            fontSize=11.7,
            leading=14,
            textColor=MOSS_DARK,
            spaceBefore=6.5,
            spaceAfter=3,
            keepWithNext=True,
        ),
        "h2_compact": ParagraphStyle(
            "Heading2Compact",
            fontName="Georgia-Bold",
            fontSize=10.1,
            leading=12.2,
            textColor=CLAY,
            spaceBefore=4,
            spaceAfter=2,
            keepWithNext=True,
        ),
        "caption": ParagraphStyle(
            "Caption",
            fontName="Calibri-Italic",
            fontSize=7.35,
            leading=8.8,
            textColor=MUTED,
            alignment=TA_CENTER,
            spaceBefore=1,
            spaceAfter=4.5,
            keepWithNext=False,
        ),
        "bullet": ParagraphStyle(
            "Bullet",
            fontName="Calibri",
            fontSize=8.9,
            leading=10.65,
            textColor=INK,
            leftIndent=14,
            firstLineIndent=-8,
            bulletIndent=4,
            bulletFontName="Calibri-Bold",
            bulletFontSize=8.3,
            spaceAfter=2.5,
        ),
        "table": ParagraphStyle(
            "TableBody",
            fontName="Calibri",
            fontSize=7.8,
            leading=9.25,
            textColor=INK,
            spaceAfter=0,
        ),
        "table_header": ParagraphStyle(
            "TableHeader",
            fontName="Calibri-Bold",
            fontSize=7.2,
            leading=8.4,
            textColor=WHITE,
            spaceAfter=0,
        ),
        "metric_value": ParagraphStyle(
            "MetricValue",
            fontName="Georgia-Bold",
            fontSize=14.8,
            leading=16.5,
            textColor=MOSS,
            alignment=TA_CENTER,
            spaceAfter=1,
        ),
        "metric_label": ParagraphStyle(
            "MetricLabel",
            fontName="Calibri-Bold",
            fontSize=6.9,
            leading=8,
            textColor=MUTED,
            alignment=TA_CENTER,
            spaceAfter=0,
        ),
        "callout_label": ParagraphStyle(
            "CalloutLabel",
            fontName="Calibri-Bold",
            fontSize=7,
            leading=8.2,
            textColor=MOSS_DARK,
            spaceAfter=2,
        ),
        "callout_body": ParagraphStyle(
            "CalloutBody",
            fontName="Calibri",
            fontSize=8.7,
            leading=10.5,
            textColor=INK,
            spaceAfter=0,
        ),
        "access": ParagraphStyle(
            "Access",
            fontName="Calibri",
            fontSize=8.1,
            leading=9.7,
            textColor=INK,
            spaceAfter=2,
        ),
    }


def paragraph_has_page_break(paragraph: DocxParagraph) -> bool:
    return bool(paragraph._p.xpath('.//w:br[@w:type="page"]'))


def paragraph_has_section_break(paragraph: DocxParagraph) -> bool:
    return paragraph._p.find(".//" + qn("w:sectPr")) is not None


def paragraph_is_numbered(paragraph: DocxParagraph) -> bool:
    return paragraph._p.find(".//" + qn("w:numPr")) is not None


def text_color(run) -> str | None:
    if run.font.color and run.font.color.rgb:
        return str(run.font.color.rgb)
    return None


def paragraph_images(
    paragraph: DocxParagraph,
    document: Document,
    *,
    max_width: float = FRAME_WIDTH,
    max_height: float | None = None,
) -> list[Image]:
    images: list[Image] = []
    for drawing in paragraph._p.iter(qn("w:drawing")):
        blip = next(drawing.iter(qn("a:blip")), None)
        extent = next(drawing.iter(qn("wp:extent")), None)
        doc_properties = next(drawing.iter(qn("wp:docPr")), None)
        if blip is None:
            continue
        relationship_id = blip.get(qn("r:embed"))
        if not relationship_id:
            continue
        part = document.part.related_parts.get(relationship_id)
        if part is None:
            continue
        blob = part.blob
        description = (
            doc_properties.get("descr", "").lower()
            if doc_properties is not None
            else ""
        )
        width = max_width
        height = 0.0
        if extent is not None:
            width = int(extent.get("cx")) / 914400 * inch
            height = int(extent.get("cy")) / 914400 * inch
        if width <= 0 or height <= 0:
            with PILImage.open(BytesIO(blob)) as image:
                width = min(max_width, image.width / 160 * inch)
                height = width * image.height / image.width

        if "placeholder captură" in description:
            desired_width = min(max_width, 6.25 * inch)
            height *= desired_width / width
            width = desired_width
        elif "bucla nexas work" in description:
            desired_width = min(max_width, 6.55 * inch)
            height *= desired_width / width
            width = desired_width
        elif "arhitectura de ansamblu" in description:
            desired_width = min(max_width, 6.05 * inch)
            height *= desired_width / width
            width = desired_width
        elif (
            "fluxul de generare" in description
            or "fluxul de punctare" in description
            or "fluxurile de sinteză" in description
            or "modelul de date" in description
        ):
            desired_width = min(max_width, 5.15 * inch)
            height *= desired_width / width
            width = desired_width
        elif "lanțul final de verificare" in description:
            desired_width = min(max_width, 6.25 * inch)
            height *= desired_width / width
            width = desired_width

        if width > max_width:
            ratio = max_width / width
            width *= ratio
            height *= ratio
        if max_height and height > max_height:
            ratio = max_height / height
            width *= ratio
            height *= ratio
        image = Image(BytesIO(blob), width=width, height=height)
        image.hAlign = "CENTER"
        images.append(image)
    return images


def table_cell_has_image(cell) -> bool:
    return next(cell._tc.iter(qn("w:drawing")), None) is not None


def cell_flowables(
    cell,
    document: Document,
    styles: dict[str, ParagraphStyle],
    *,
    max_width: float,
) -> list[Flowable]:
    result: list[Flowable] = []
    for paragraph in cell.paragraphs:
        for image in paragraph_images(
            paragraph,
            document,
            max_width=max_width,
            max_height=1.55 * inch,
        ):
            result.append(image)
        text = paragraph.text.strip()
        if text:
            result.append(Paragraph(escape(text), styles["access"]))
    return result or [Spacer(1, 1)]


def table_widths(docx_table: DocxTable, column_count: int) -> list[float]:
    grid = docx_table._tbl.find(qn("w:tblGrid"))
    values: list[int] = []
    if grid is not None:
        for col in grid.findall(qn("w:gridCol")):
            raw = col.get(qn("w:w"))
            if raw:
                values.append(int(raw))
    if len(values) != column_count or sum(values) <= 0:
        return [FRAME_WIDTH / column_count] * column_count
    total = sum(values)
    return [FRAME_WIDTH * value / total for value in values]


def build_callout(
    docx_table: DocxTable,
    styles: dict[str, ParagraphStyle],
) -> Flowable:
    cell = docx_table.cell(0, 0)
    paragraphs = [paragraph.text.strip() for paragraph in cell.paragraphs if paragraph.text.strip()]
    label = paragraphs[0] if paragraphs else ""
    body = paragraphs[1] if len(paragraphs) > 1 else ""
    content = [
        Paragraph(escape(label.upper()), styles["callout_label"]),
        Paragraph(escape(body), styles["callout_body"]),
    ]
    table = Table([[content]], colWidths=[FRAME_WIDTH], hAlign="LEFT")
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), MOSS_PALE),
                ("BOX", (0, 0), (-1, -1), 0.45, BORDER),
                ("LINEBEFORE", (0, 0), (0, -1), 3.2, MOSS),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
            ]
        )
    )
    return KeepTogether([table, Spacer(1, 4)])


def build_metric_strip(
    docx_table: DocxTable,
    styles: dict[str, ParagraphStyle],
) -> Flowable:
    cells: list[list[Flowable]] = []
    for cell in docx_table.rows[0].cells:
        texts = [paragraph.text.strip() for paragraph in cell.paragraphs if paragraph.text.strip()]
        value = texts[0] if texts else ""
        label = texts[1] if len(texts) > 1 else ""
        cells.append(
            [
                Paragraph(escape(value), styles["metric_value"]),
                Paragraph(escape(label), styles["metric_label"]),
            ]
        )
    table = Table(
        [cells],
        colWidths=[FRAME_WIDTH / len(cells)] * len(cells),
        hAlign="LEFT",
    )
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), SURFACE),
                ("GRID", (0, 0), (-1, -1), 0.45, BORDER),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ]
        )
    )
    return KeepTogether([table, Spacer(1, 4)])


def build_access_table(
    docx_table: DocxTable,
    document: Document,
    styles: dict[str, ParagraphStyle],
) -> Flowable:
    widths = table_widths(docx_table, len(docx_table.columns))
    row: list[list[Flowable]] = []
    for index, cell in enumerate(docx_table.rows[0].cells):
        row.append(
            cell_flowables(
                cell,
                document,
                styles,
                max_width=max(50, widths[index] - 18),
            )
        )
    table = Table([row], colWidths=widths, hAlign="LEFT")
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, 0), SURFACE),
                ("BACKGROUND", (1, 0), (-1, 0), MOSS_PALE),
                ("BOX", (0, 0), (-1, -1), 0.5, BORDER),
                ("INNERGRID", (0, 0), (-1, -1), 0.45, BORDER),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 8),
                ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                ("TOPPADDING", (0, 0), (-1, -1), 7),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
            ]
        )
    )
    return KeepTogether([table, Spacer(1, 4)])


def build_data_table(
    docx_table: DocxTable,
    styles: dict[str, ParagraphStyle],
) -> Flowable:
    column_count = len(docx_table.columns)
    widths = table_widths(docx_table, column_count)
    data: list[list[Paragraph]] = []
    for row_index, row in enumerate(docx_table.rows):
        current: list[Paragraph] = []
        for cell in row.cells:
            text = " ".join(
                paragraph.text.strip()
                for paragraph in cell.paragraphs
                if paragraph.text.strip()
            )
            style = styles["table_header"] if row_index == 0 else styles["table"]
            current.append(Paragraph(escape(text), style))
        data.append(current)
    table = Table(
        data,
        colWidths=widths,
        hAlign="LEFT",
        repeatRows=1,
        splitByRow=1,
    )
    commands = [
        ("BACKGROUND", (0, 0), (-1, 0), MOSS),
        ("GRID", (0, 0), (-1, -1), 0.4, BORDER),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 4.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4.5),
    ]
    for row_index in range(1, len(data)):
        fill = SURFACE if row_index % 2 else CREAM
        commands.append(("BACKGROUND", (0, row_index), (-1, row_index), fill))
    table.setStyle(TableStyle(commands))
    return table


def convert_table(
    docx_table: DocxTable,
    document: Document,
    styles: dict[str, ParagraphStyle],
) -> Flowable:
    rows = len(docx_table.rows)
    columns = len(docx_table.columns)
    if rows == 1 and columns == 1:
        return build_callout(docx_table, styles)
    if rows == 1 and columns >= 4 and all(
        len([p for p in cell.paragraphs if p.text.strip()]) >= 2
        for cell in docx_table.rows[0].cells
    ):
        return build_metric_strip(docx_table, styles)
    if rows == 1 and any(table_cell_has_image(cell) for cell in docx_table.rows[0].cells):
        return build_access_table(docx_table, document, styles)
    return build_data_table(docx_table, styles)


def paragraph_flowables(
    paragraph: DocxParagraph,
    document: Document,
    styles: dict[str, ParagraphStyle],
) -> list[Flowable]:
    if paragraph_has_page_break(paragraph):
        return [PageBreak()]

    output: list[Flowable] = []
    images = paragraph_images(paragraph, document, max_width=FRAME_WIDTH)
    for image in images:
        output.extend([Spacer(1, 1.5), image, Spacer(1, 1)])

    text = paragraph.text.strip()
    if not text:
        return output

    style_name = paragraph.style.name if paragraph.style else ""
    if style_name == "Heading 1":
        output.append(Paragraph(escape(text), styles["h1"]))
    elif style_name == "Heading 2":
        compact = False
        for run in paragraph.runs:
            if run.font.size and run.font.size.pt <= 12:
                compact = True
        output.append(
            Paragraph(
                escape(text),
                styles["h2_compact"] if compact else styles["h2"],
            )
        )
    elif style_name == "Caption":
        output.append(Paragraph(escape(text), styles["caption"]))
    elif paragraph_is_numbered(paragraph):
        output.append(Paragraph(escape(text), styles["bullet"], bulletText="-"))
    else:
        max_size = max(
            [run.font.size.pt for run in paragraph.runs if run.font.size]
            or [0]
        )
        color = next(
            (text_color(run) for run in paragraph.runs if text_color(run)),
            None,
        )
        if text.isupper() and len(text) <= 70:
            output.append(Paragraph(escape(text), styles["kicker"]))
        elif max_size >= 10.8 or color == source.MUTED:
            output.extend(
                [
                    Paragraph(escape(text), styles["lead"]),
                    HRFlowable(
                        width="100%",
                        thickness=0.7,
                        color=SAND,
                        spaceBefore=0,
                        spaceAfter=5,
                    ),
                ]
            )
        else:
            output.append(Paragraph(escape(text), styles["body"]))
    return output


def body_story(document: Document, styles: dict[str, ParagraphStyle]) -> list[Flowable]:
    story: list[Flowable] = []
    section_index = 0
    for child in document.element.body.iterchildren():
        if child.tag == qn("w:p"):
            paragraph = DocxParagraph(child, document)
            if paragraph_has_section_break(paragraph):
                section_index += 1
                if section_index >= 2:
                    break
                continue
            if section_index != 1:
                continue
            story.extend(paragraph_flowables(paragraph, document, styles))
        elif child.tag == qn("w:tbl") and section_index == 1:
            converted = convert_table(
                DocxTable(child, document),
                document,
                styles,
            )
            story.append(converted)
            if isinstance(converted, Table):
                story.append(Spacer(1, 2))
    return story


class BodyDocument(BaseDocTemplate):
    def __init__(self, filename: str | Path):
        super().__init__(
            str(filename),
            pagesize=A4,
            leftMargin=LEFT,
            rightMargin=RIGHT,
            topMargin=TOP,
            bottomMargin=BOTTOM,
            title="Nexas Work - Specificație tehnică InfoEducație 2026",
            author="Alex",
            subject="Dosar tehnic pentru juriu",
        )
        frame = Frame(
            LEFT,
            BOTTOM,
            FRAME_WIDTH,
            FRAME_HEIGHT,
            id="body",
            leftPadding=0,
            rightPadding=0,
            topPadding=0,
            bottomPadding=0,
        )
        self.addPageTemplates(
            PageTemplate(id="jury-body", frames=[frame], onPage=draw_page_furniture)
        )


def draw_page_furniture(pdf_canvas: canvas.Canvas, document: BodyDocument) -> None:
    pdf_canvas.saveState()
    pdf_canvas.setFillColor(CREAM)
    pdf_canvas.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT, fill=1, stroke=0)

    top_y = PAGE_HEIGHT - 0.37 * inch
    logo = source.LOGO_PATH
    pdf_canvas.drawImage(
        str(logo),
        LEFT,
        top_y - 10,
        width=13,
        height=13,
        mask="auto",
        preserveAspectRatio=True,
    )
    pdf_canvas.setFont("Calibri-Bold", 7.1)
    pdf_canvas.setFillColor(INK)
    pdf_canvas.drawString(LEFT + 18, top_y - 7, "NEXAS WORK")
    pdf_canvas.setFont("Calibri-Bold", 6.9)
    pdf_canvas.setFillColor(MUTED)
    pdf_canvas.drawString(LEFT + 75, top_y - 7, "/  SPECIFICAȚIE TEHNICĂ")
    pdf_canvas.setFillColor(MOSS)
    pdf_canvas.drawRightString(PAGE_WIDTH - RIGHT, top_y - 7, "INFOEDUCAȚIE 2026")
    pdf_canvas.setStrokeColor(BORDER)
    pdf_canvas.setLineWidth(0.45)
    pdf_canvas.line(LEFT, top_y - 14, PAGE_WIDTH - RIGHT, top_y - 14)

    bottom_y = 0.36 * inch
    pdf_canvas.line(LEFT, bottom_y + 12, PAGE_WIDTH - RIGHT, bottom_y + 12)
    pdf_canvas.setFont("Calibri-Bold", 6.6)
    pdf_canvas.setFillColor(MUTED)
    pdf_canvas.drawString(
        LEFT,
        bottom_y,
        f"EDIȚIA JURIULUI 01  |  {source.EDITION_DATE}",
    )
    pdf_canvas.drawRightString(
        PAGE_WIDTH - RIGHT,
        bottom_y,
        f"PAGINA {pdf_canvas.getPageNumber() + 1}",
    )
    pdf_canvas.restoreState()


def full_bleed_pdf(image_path: Path, output_path: Path) -> None:
    pdf = canvas.Canvas(str(output_path), pagesize=A4)
    pdf.drawImage(
        str(image_path),
        0,
        0,
        width=PAGE_WIDTH,
        height=PAGE_HEIGHT,
        preserveAspectRatio=False,
        mask="auto",
    )
    pdf.showPage()
    pdf.save()


def merge_pdfs(cover_path: Path, body_path: Path, back_path: Path) -> int:
    writer = PdfWriter()
    for path in (cover_path, body_path, back_path):
        reader = PdfReader(str(path))
        for page in reader.pages:
            writer.add_page(page)
    writer.add_metadata(
        {
            "/Title": "Nexas Work - Specificație tehnică InfoEducație 2026",
            "/Author": "Alex",
            "/Subject": "Dosar tehnic pentru juriu",
        }
    )
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    with OUTPUT_PDF.open("wb") as stream:
        writer.write(stream)
    return len(writer.pages)


def main() -> None:
    register_fonts()
    styles = build_styles()
    document = Document(DOCX_PATH)

    TMP_DIR.mkdir(parents=True, exist_ok=True)
    cover_pdf = TMP_DIR / "cover.pdf"
    body_pdf = TMP_DIR / "body.pdf"
    back_pdf = TMP_DIR / "back.pdf"

    full_bleed_pdf(source.ASSET_DIR / "cover.png", cover_pdf)
    story = body_story(document, styles)
    BodyDocument(body_pdf).build(story)
    full_bleed_pdf(source.ASSET_DIR / "back-cover.png", back_pdf)

    page_count = merge_pdfs(cover_pdf, body_pdf, back_pdf)
    print(f"{OUTPUT_PDF} | {page_count} pages")


if __name__ == "__main__":
    main()
