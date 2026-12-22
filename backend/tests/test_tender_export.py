from io import BytesIO

from openpyxl import load_workbook

from app.services.tender_export import build_pdf, build_xlsx

EXCEL_ROW = [
    "TND-2026-0001",
    "REF-1",
    "Ministry of Health",
    "=1+1",
    "Government",
    None,
    None,
    "Upcoming",
    12500000.0,
    "Sagor Saha",
]


def test_xlsx_keeps_formula_text_as_text():
    data = build_xlsx([EXCEL_ROW])
    ws = load_workbook(BytesIO(data)).active
    assert ws["A1"].value == "Tender ID"
    assert ws["D2"].value == "=1+1"
    assert ws["D2"].data_type == "s"


def test_pdf_is_created_even_with_special_characters():
    rows = [["TND-1", "A & B <Ltd>", "Lifts <b>bold</b>", "-", "25 Dec 2026 12:45", "Upcoming", "1.00"]]
    data = build_pdf("Report", "Subtitle", rows)
    assert data.startswith(b"%PDF")