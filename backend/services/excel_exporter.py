import os
import datetime
import tempfile
from typing import List, Dict

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side, GradientFill
from openpyxl.utils import get_column_letter


TIER_COLORS = {
    "Strong Match": ("1A7A4A", "D4EDDA"),   # dark green header, light green row
    "Good Match":   ("856404", "FFF3CD"),   # amber header, light amber row
    "Partial Match":("721C24", "F8D7DA"),   # red header, light red row
}

DEFAULT_COLORS = ("2D3A5A", "F0F4FF")


def _thin_border():
    thin = Side(style="thin", color="D0D7E8")
    return Border(left=thin, right=thin, top=thin, bottom=thin)


def export_to_excel(results: List[Dict], jd_filename: str) -> str:
    """
    Generate a formatted Excel report with one row per filtered candidate.
    Columns: Resume File | Matched Skills | Personal Details | Work Experience | Score | Tier
    """
    wb = Workbook()
    ws = wb.active
    ws.title = "Screening Results"

    # ── Title row ─────────────────────────────────────────────────────────────
    jd_base = os.path.splitext(jd_filename)[0]
    date_str = datetime.datetime.now().strftime("%B %d, %Y · %H:%M")
    ws.merge_cells("A1:F1")
    title_cell = ws["A1"]
    title_cell.value = f"Resume Screening Report  ·  {jd_base}  ·  {date_str}"
    title_cell.font = Font(name="Calibri", bold=True, size=14, color="FFFFFF")
    title_cell.fill = PatternFill(start_color="0D1B3E", end_color="0D1B3E", fill_type="solid")
    title_cell.alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[1].height = 36

    # ── Column headers ────────────────────────────────────────────────────────
    headers = [
        "Resume File",
        "Matched Skills",
        "Personal Details",
        "Work Experience",
        "Score",
        "Tier",
    ]
    header_fill = PatternFill(start_color="1A2952", end_color="1A2952", fill_type="solid")
    header_font = Font(name="Calibri", bold=True, color="FFFFFF", size=11)

    for col, header in enumerate(headers, 1):
        cell = ws.cell(row=2, column=col, value=header)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = _thin_border()

    ws.row_dimensions[2].height = 28

    # ── Data rows ─────────────────────────────────────────────────────────────
    for row_idx, result in enumerate(results, 3):
        tier = result.get("tier", "Partial Match")
        _, bg_hex = TIER_COLORS.get(tier, DEFAULT_COLORS)
        row_fill = PatternFill(start_color=bg_hex, end_color=bg_hex, fill_type="solid")

        data_font = Font(name="Calibri", size=10)
        bold_font = Font(name="Calibri", size=10, bold=True)

        # Col 1: Filename
        c1 = ws.cell(row=row_idx, column=1, value=result.get("filename", ""))
        c1.font = bold_font

        # Col 2: Matched skills (comma-separated)
        skills = result.get("matched_skills", [])
        c2 = ws.cell(row=row_idx, column=2, value=", ".join(skills) if skills else "—")
        c2.font = data_font

        # Col 3: Personal details
        name = result.get("name", "N/A")
        phone = result.get("phone", "N/A")
        c3 = ws.cell(row=row_idx, column=3, value=f"Name:  {name}\nPhone: {phone}")
        c3.font = data_font

        # Col 4: Work experience
        c4 = ws.cell(row=row_idx, column=4, value=result.get("work_experience", "—"))
        c4.font = data_font

        # Col 5: Score
        score_val = result.get("score", 0)
        c5 = ws.cell(row=row_idx, column=5, value=f"{score_val}%")
        c5.font = Font(name="Calibri", bold=True, size=11)

        # Col 6: Tier
        hdr_hex, _ = TIER_COLORS.get(tier, DEFAULT_COLORS)
        c6 = ws.cell(row=row_idx, column=6, value=tier)
        c6.font = Font(name="Calibri", bold=True, color=hdr_hex, size=10)

        # Apply styling to all cells in row
        for col in range(1, 7):
            cell = ws.cell(row=row_idx, column=col)
            cell.fill = row_fill
            cell.alignment = Alignment(wrap_text=True, vertical="top")
            cell.border = _thin_border()

        ws.row_dimensions[row_idx].height = 70

    # ── Column widths ─────────────────────────────────────────────────────────
    col_widths = [28, 42, 26, 52, 10, 16]
    for col, width in enumerate(col_widths, 1):
        ws.column_dimensions[get_column_letter(col)].width = width

    # ── Freeze header rows ────────────────────────────────────────────────────
    ws.freeze_panes = "A3"

    # ── Save ──────────────────────────────────────────────────────────────────
    date_tag = datetime.datetime.now().strftime("%Y-%m-%d_%H%M")
    safe_jd = "".join(c if c.isalnum() or c in "-_" else "_" for c in jd_base)
    filename = f"screening_{safe_jd}_{date_tag}.xlsx"
    output_path = os.path.join(tempfile.gettempdir(), filename)
    wb.save(output_path)

    print(f"[EXCEL] Saved report: {output_path}")
    return output_path