import os
import pdfplumber
import pytesseract
from pdf2image import convert_from_path
from typing import List, Dict


def parse_single_resume(file_path: str, filename: str) -> dict | None:
    """Extract text from a single PDF — tries pdfplumber first, then OCR."""
    try:
        # Try fast text extraction first
        text = ""
        with pdfplumber.open(file_path) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"

        # Fall back to OCR if no text found
        if not text.strip():
            images = convert_from_path(file_path, dpi=150, first_page=1, last_page=3)
            for image in images:
                page_text = pytesseract.image_to_string(image, config='--psm 6')
                if page_text:
                    text += page_text + "\n"

        if text.strip():
            return {
                "filename": filename,
                "path": file_path,
                "text": text.strip(),
            }
        return None

    except Exception as e:
        print(f"[WARNING] Could not parse {filename}: {e}")
        return None


def get_pdf_files(folder_path: str) -> List[str]:
    """Return sorted list of PDF filenames in folder."""
    if not os.path.exists(folder_path):
        raise FileNotFoundError(f"Resume folder not found: {folder_path}")
    if not os.path.isdir(folder_path):
        raise NotADirectoryError(f"Path is not a directory: {folder_path}")

    return sorted([
        f for f in os.listdir(folder_path)
        if f.lower().endswith(".pdf") and
        os.path.isfile(os.path.join(folder_path, f))
    ])