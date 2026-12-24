from datetime import datetime, timezone
from decimal import Decimal
from io import BytesIO

from openpyxl import load_workbook

from app.schemas.dashboard import CountItem
from app.schemas.report import (
    OverdueMilestoneRow,
    ProjectGroup,
    ProjectReport,
    ProjectReportRow,
    ProjectSummary,
    TenderGroup,
    TenderReport,
    TenderReportRow,
    TenderSummary,
)
from app.services.report_export import (
    project_report_pdf,
    project_report_xlsx,
    tender_report_pdf,
    tender_report_xlsx,
)


def make_tender_report() -> TenderReport:
    return TenderReport(
        summary=TenderSummary(total=1, upcoming=1, submitted=0, won=0, lost=0, not_participated=0),
        by_status=[CountItem(name="Upcoming", value=1)],
        by_organization=[TenderGroup(name="A & B <Ltd>", total=1, won=0, lost=0)],
        by_category=[TenderGroup(name="No category", total=1, won=0, lost=0)],
        by_employee=[TenderGroup(name="Unassigned", total=1, won=0, lost=0)],
        rows=[
            TenderReportRow(
                id=1, tender_id="TND-1", organization="A & B <Ltd>", title="=1+1",
                category=None, status="Upcoming",
                deadline=datetime(2026, 12, 25, 6, 45, tzinfo=timezone.utc),
                estimated_cost=Decimal("100.50"), assigned_to=None,
            )
        ],
        row_limit_reached=False,
    )


def make_project_report() -> ProjectReport:
    return ProjectReport(
        summary=ProjectSummary(total=1, upcoming=0, running=1, completed=0, on_hold=0,
                               delayed=1, average_progress=12.5),
        by_status=[CountItem(name="Running", value=1)],
        by_organization=[ProjectGroup(name="City <Hospital>", total=1, running=1, completed=0)],
        by_employee=[ProjectGroup(name="Test & Co", total=1, running=1, completed=0)],
        rows=[
            ProjectReportRow(id=1, project_id="PRJ-1", name="Lifts", client="City", status="Running",
                             manager=None, expected_completion_date=None, progress=None, overdue_count=0)
        ],
        overdue_milestones=[
            OverdueMilestoneRow(milestone_id=1, project_pk=1, project_code="PRJ-1", project_name="Lifts",
                                milestone="Delivery", planned_completion_date=None, days_overdue=3,
                                assigned_to=None, status="In Progress")
        ],
        row_limit_reached=False,
    )


def test_tender_xlsx_has_sheets_and_keeps_formula_as_text():
    data = tender_report_xlsx(make_tender_report(), "all dates", "now")
    wb = load_workbook(BytesIO(data))
    assert wb.sheetnames == [
        "Summary", "By status", "By organization", "By employee", "By category", "Tenders"
    ]
    ws = wb["Tenders"]
    assert ws["C2"].value == "=1+1"
    assert ws["C2"].data_type == "s"


def test_project_xlsx_has_sheets():
    data = project_report_xlsx(make_project_report(), "all dates", "now")
    wb = load_workbook(BytesIO(data))
    assert wb.sheetnames == [
        "Summary", "By status", "By organization", "By employee", "Projects", "Overdue milestones"
    ]
    assert wb["Overdue milestones"]["E2"].value == 3


def test_pdfs_are_created_with_special_characters():
    assert tender_report_pdf(make_tender_report(), "Sub & <title>").startswith(b"%PDF")
    assert project_report_pdf(make_project_report(), "Sub & <title>").startswith(b"%PDF")


def test_pdf_with_no_rows_still_works():
    empty = make_tender_report()
    empty.rows, empty.by_status = [], []
    assert tender_report_pdf(empty, "Empty").startswith(b"%PDF")