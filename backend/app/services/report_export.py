from datetime import date, datetime
from decimal import Decimal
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

from app.schemas.report import ProjectReport, TenderReport
from app.services.reports import DHAKA

DATE_FORMAT = "dd mmm yyyy"
DATETIME_FORMAT = "dd mmm yyyy hh:mm"
MONEY_FORMAT = "#,##0.00"

TENDER_GROUP_HEADERS = ["Name", "Total", "Won", "Lost"]
PROJECT_GROUP_HEADERS = ["Name", "Total", "Running", "Completed"]


# ---------- small helpers ----------


def _naive(dt: datetime | None) -> datetime | None:
    """Excel cannot store time zones, so convert to Dhaka time and drop the zone."""
    return dt.astimezone(DHAKA).replace(tzinfo=None) if dt else None


def _number(value):
    return float(value) if isinstance(value, Decimal) else value


def _fmt_date(d: date | None) -> str:
    return d.strftime("%d %b %Y") if d else "-"


def _fmt_dt(dt: datetime | None) -> str:
    return dt.astimezone(DHAKA).strftime("%d %b %Y %H:%M") if dt else "-"


def _fmt_money(value) -> str:
    return f"{value:,.2f}" if value is not None else "-"


def _text(value) -> str:
    return "-" if value is None or value == "" else str(value)


# ---------- Excel ----------


def _write_sheet(wb: Workbook, title: str, headers, rows, widths, formats=None) -> None:
    """formats maps a 1-based column number to an Excel number format."""
    ws = wb.create_sheet(title)
    header_fill = PatternFill("solid", fgColor="0F2A4A")
    for col, name in enumerate(headers, start=1):
        cell = ws.cell(row=1, column=col, value=name)
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = header_fill
        cell.alignment = Alignment(vertical="center", wrap_text=True)

    for r, row in enumerate(rows, start=2):
        for c, value in enumerate(row, start=1):
            cell = ws.cell(row=r, column=c, value=_number(value))
            if isinstance(value, str):
                cell.data_type = "s"  # stops text like =1+1 from running as a formula
                cell.alignment = Alignment(vertical="top", wrap_text=True)
            fmt = (formats or {}).get(c)
            if fmt and value is not None:
                cell.number_format = fmt

    for col, width in enumerate(widths, start=1):
        ws.column_dimensions[get_column_letter(col)].width = width
    ws.freeze_panes = "A2"
    ws.auto_filter.ref = f"A1:{get_column_letter(len(headers))}{max(len(rows) + 1, 1)}"


def _finish(wb: Workbook) -> bytes:
    buffer = BytesIO()
    wb.save(buffer)
    return buffer.getvalue()


def _new_workbook() -> Workbook:
    wb = Workbook()
    wb.remove(wb.active)
    return wb


def tender_report_xlsx(report: TenderReport, period: str, generated: str) -> bytes:
    s = report.summary
    wb = _new_workbook()
    _write_sheet(
        wb,
        "Summary",
        ["Measure", "Value"],
        [
            ["Period (submission deadline)", period],
            ["Generated", generated],
            ["Total tenders", s.total],
            ["Upcoming", s.upcoming],
            ["Submitted", s.submitted],
            ["Won", s.won],
            ["Lost", s.lost],
            ["Not participated", s.not_participated],
        ],
        [34, 40],
    )
    _write_sheet(
        wb, "By status", ["Status", "Tenders"],
        [[i.name, i.value] for i in report.by_status], [30, 12],
    )
    for title, rows in (
        ("By organization", report.by_organization),
        ("By employee", report.by_employee),
        ("By category", report.by_category),
    ):
        _write_sheet(
            wb, title, TENDER_GROUP_HEADERS,
            [[g.name, g.total, g.won, g.lost] for g in rows], [40, 10, 10, 10],
        )
    _write_sheet(
        wb,
        "Tenders",
        ["Tender ID", "Organization", "Title", "Category", "Deadline", "Status",
         "Estimated cost (BDT)", "Assigned to"],
        [
            [r.tender_id, r.organization, r.title, r.category or "", _naive(r.deadline),
             r.status, r.estimated_cost, r.assigned_to or ""]
            for r in report.rows
        ],
        [18, 30, 50, 20, 20, 20, 20, 24],
        {5: DATETIME_FORMAT, 7: MONEY_FORMAT},
    )
    return _finish(wb)


def project_report_xlsx(report: ProjectReport, period: str, generated: str) -> bytes:
    s = report.summary
    wb = _new_workbook()
    _write_sheet(
        wb,
        "Summary",
        ["Measure", "Value"],
        [
            ["Period (project created)", period],
            ["Generated", generated],
            ["Total projects", s.total],
            ["Upcoming", s.upcoming],
            ["Running", s.running],
            ["Completed", s.completed],
            ["On hold", s.on_hold],
            ["Delayed", s.delayed],
            ["Average progress (%)", s.average_progress],
        ],
        [34, 40],
    )
    _write_sheet(
        wb, "By status", ["Status", "Projects"],
        [[i.name, i.value] for i in report.by_status], [30, 12],
    )
    for title, rows in (
        ("By organization", report.by_organization),
        ("By employee", report.by_employee),
    ):
        _write_sheet(
            wb, title, PROJECT_GROUP_HEADERS,
            [[g.name, g.total, g.running, g.completed] for g in rows], [40, 10, 10, 12],
        )
    _write_sheet(
        wb,
        "Projects",
        ["Project ID", "Name", "Client", "Status", "Manager", "Expected finish",
         "Progress (%)", "Overdue milestones"],
        [
            [r.project_id, r.name, r.client, r.status, r.manager or "",
             r.expected_completion_date, r.progress, r.overdue_count]
            for r in report.rows
        ],
        [16, 50, 30, 28, 24, 16, 14, 18],
        {6: DATE_FORMAT},
    )
    _write_sheet(
        wb,
        "Overdue milestones",
        ["Project ID", "Project name", "Milestone", "Planned completion", "Days late",
         "Assigned to", "Status"],
        [
            [m.project_code, m.project_name, m.milestone, m.planned_completion_date,
             m.days_overdue, m.assigned_to or "", m.status]
            for m in report.overdue_milestones
        ],
        [16, 50, 30, 18, 12, 24, 16],
        {4: DATE_FORMAT},
    )
    return _finish(wb)


# ---------- PDF ----------

PAGE_WIDTH_MM = 277  # landscape A4 (297 mm) minus 10 mm margins


def _footer(canvas, doc) -> None:
    canvas.saveState()
    canvas.setFont("Helvetica", 8)
    canvas.drawRightString(287 * mm, 7 * mm, f"Page {doc.page}")
    canvas.restoreState()


def _pdf(title: str, subtitle: str, sections) -> bytes:
    """sections: list of (heading, headers, rows, weights, width_fraction)."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=landscape(A4),
        leftMargin=10 * mm,
        rightMargin=10 * mm,
        topMargin=12 * mm,
        bottomMargin=14 * mm,
        title=title,
    )
    styles = getSampleStyleSheet()
    cell = ParagraphStyle("cell", parent=styles["BodyText"], fontSize=8, leading=10)
    head = ParagraphStyle("head", parent=cell, textColor=colors.white, fontName="Helvetica-Bold")

    def para(value, style):
        return Paragraph(escape(_text(value)), style)

    story = [Paragraph(escape(title), styles["Title"]), Paragraph(escape(subtitle), styles["Normal"])]
    for heading, headers, rows, weights, fraction in sections:
        story.append(Spacer(1, 6 * mm))
        story.append(Paragraph(escape(heading), styles["Heading3"]))
        if not rows:
            story.append(Paragraph("No data.", styles["Normal"]))
            continue
        total_width = PAGE_WIDTH_MM * fraction
        widths = [total_width * w / sum(weights) * mm for w in weights]
        data = [[para(h, head) for h in headers]]
        data += [[para(v, cell) for v in row] for row in rows]
        table = Table(data, colWidths=widths, repeatRows=1, hAlign="LEFT")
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
        story.append(table)

    doc.build(story, onFirstPage=_footer, onLaterPages=_footer)
    return buffer.getvalue()


def tender_report_pdf(report: TenderReport, subtitle: str) -> bytes:
    s = report.summary
    sections = [
        ("Summary", ["Measure", "Value"],
         [["Total tenders", s.total], ["Upcoming", s.upcoming], ["Submitted", s.submitted],
          ["Won", s.won], ["Lost", s.lost], ["Not participated", s.not_participated]],
         [3, 1], 0.4),
        ("Tenders by status", ["Status", "Tenders"],
         [[i.name, i.value] for i in report.by_status], [3, 1], 0.4),
        ("By organization", TENDER_GROUP_HEADERS,
         [[g.name, g.total, g.won, g.lost] for g in report.by_organization], [6, 1, 1, 1], 0.7),
        ("By employee", TENDER_GROUP_HEADERS,
         [[g.name, g.total, g.won, g.lost] for g in report.by_employee], [6, 1, 1, 1], 0.7),
        ("By category", TENDER_GROUP_HEADERS,
         [[g.name, g.total, g.won, g.lost] for g in report.by_category], [6, 1, 1, 1], 0.7),
        ("Tenders",
         ["Tender ID", "Organization", "Title", "Category", "Deadline", "Status",
          "Est. cost (BDT)", "Assigned to"],
         [[r.tender_id, r.organization, r.title, r.category, _fmt_dt(r.deadline), r.status,
           _fmt_money(r.estimated_cost), r.assigned_to] for r in report.rows],
         [2, 3, 5, 2, 2.4, 2, 2.2, 2.4], 1.0),
    ]
    return _pdf("Walton Lift - Tender Report", subtitle, sections)


def project_report_pdf(report: ProjectReport, subtitle: str) -> bytes:
    s = report.summary
    sections = [
        ("Summary", ["Measure", "Value"],
         [["Total projects", s.total], ["Upcoming", s.upcoming], ["Running", s.running],
          ["Completed", s.completed], ["On hold", s.on_hold], ["Delayed", s.delayed],
          ["Average progress", f"{s.average_progress}%"]],
         [3, 1], 0.4),
        ("Projects by status", ["Status", "Projects"],
         [[i.name, i.value] for i in report.by_status], [3, 1], 0.4),
        ("By client organization", PROJECT_GROUP_HEADERS,
         [[g.name, g.total, g.running, g.completed] for g in report.by_organization],
         [6, 1, 1, 1.3], 0.7),
        ("By employee (manager or team member)", PROJECT_GROUP_HEADERS,
         [[g.name, g.total, g.running, g.completed] for g in report.by_employee],
         [6, 1, 1, 1.3], 0.7),
        ("Project progress",
         ["Project ID", "Name", "Client", "Status", "Manager", "Expected finish",
          "Progress", "Overdue"],
         [[r.project_id, r.name, r.client, r.status, r.manager,
           _fmt_date(r.expected_completion_date),
           "No milestones" if r.progress is None else f"{r.progress}%", r.overdue_count]
          for r in report.rows],
         [2, 5, 3, 3, 2.4, 2.2, 1.8, 1.2], 1.0),
        ("Overdue milestones",
         ["Project ID", "Project name", "Milestone", "Planned completion", "Days late",
          "Assigned to", "Status"],
         [[m.project_code, m.project_name, m.milestone, _fmt_date(m.planned_completion_date),
           m.days_overdue, m.assigned_to, m.status] for m in report.overdue_milestones],
         [2, 5, 3, 2.4, 1.3, 2.4, 2], 1.0),
    ]
    return _pdf("Walton Lift - Project Report", subtitle, sections)