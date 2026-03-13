import os
import pdfplumber
from docx import Document


def parse_jd(file_path: str) -> str:
    """Extract text from a job description file (PDF or DOCX)."""
    ext = os.path.splitext(file_path)[1].lower()

    if ext == ".pdf":
        text = ""
        with pdfplumber.open(file_path) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
        return text.strip()

    elif ext in (".docx", ".doc"):
        doc = Document(file_path)
        paragraphs = [para.text for para in doc.paragraphs if para.text.strip()]
        return "\n".join(paragraphs)

    else:
        raise ValueError(f"Unsupported JD file format: {ext}. Please upload PDF or DOCX.")