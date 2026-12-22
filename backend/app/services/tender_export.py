from io import BytesIO
from xml.sax.saxutils import escape

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

EXCEL_HEADERS = [
    "Tender ID",
    "Reference",
    "Organization",
    "Title",
    "Category",
    "Publication date",
    "Submission deadline",
    "Status",
    "Estimated cost (BDT)",
    "Assigned to",
]
EXCEL_WIDTHS = [16, 20, 30, 50, 20, 16, 20, 20, 20, 24]

PDF_HEADERS = [
    "Tender ID",
    "Organization",
    "Title",
    "Category",
    "Deadline",
    "Status",
    "Est. cost (BDT)",
]
PDF_WIDTHS_MM = [30, 48, 80, 24, 32, 26, 32]


def build_xlsx(rows: list[list]) -> bytes:
    """rows follow EXCEL_HEADERS. Text is always stored as text, never as a formula."""
    wb = Workbook()
    ws = wb.active
    ws.title = "Tenders"

    header_fill = PatternFill("solid", fgColor="0F2A4A")
    for col, name in enumerate(EXCEL_HEADERS, start=1):
        cell = ws.cell(row=1, column=col, value=name)
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = header_fill
        cell.alignment = Alignment(vertical="center", wrap_text=True)

    for r, row in enumerate(rows, start=2):
        for c, value in enumerate(row, start=1):
            cell = ws.cell(row=r, column=c, value=value)
            if isinstance(value, str):
                cell.data_type = "s"  # stops text like =1+1 from running as a formula
                cell.alignment = Alignment(vertical="top", wrap_text=True)
        ws.cell(row=r, column=6).number_format = "dd mmm yyyy"
        ws.cell(row=r, column=7).number_format = "dd mmm yyyy hh:mm"
        ws.cell(row=r, column=9).number_format = "#,##0.00"

    for col, width in enumerate(EXCEL_WIDTHS, start=1):
        ws.column_dimensions[get_column_letter(col)].width = width
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(EXCEL_HEADERS))}{max(len(rows) + 1, 1)}"

    buffer = BytesIO()
    wb.save(buffer)
    return buffer.getvalue()


def build_pdf(title: str, subtitle: str, rows: list[list[str]]) -> bytes:
    """rows follow PDF_HEADERS. Plain strings only."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=landscape(A4),
        leftMargin=10 * mm,
        rightMargin=10 * mm,
        topMargin=12 * mm,
        bottomMargin=12 * mm,
        title=title,
    )
    styles = getSampleStyleSheet()
    cell_style = ParagraphStyle("cell", parent=styles["BodyText"], fontSize=8, leading=10)
    head_style = ParagraphStyle(
        "head", parent=cell_style, textColor=colors.white, fontName="Helvetica-Bold"
    )

    def para(text, style):
        return Paragraph(escape(str(text or "-")), style)

    data = [[para(h, head_style) for h in PDF_HEADERS]]
    for row in rows:
        data.append([para(v, cell_style) for v in row])

    table = Table(data, colWidths=[w * mm for w in PDF_WIDTHS_MM], repeatRows=1)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0F2A4A")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#CBD5E1")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F1F5F9")]),
            ]
        )
    )

    story = [
        Paragraph(escape(title), styles["Title"]),
        Paragraph(escape(subtitle), styles["Normal"]),
        Spacer(1, 6 * mm),
        table,
    ]
    doc.build(story)
    return buffer.getvalue()