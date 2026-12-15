from pathlib import Path

import fitz  # PyMuPDF

from .schema import Page


def load_pdf(path: str | Path) -> list[Page]:
    """Read a digital PDF and return page-wise text with page numbers."""
    path = Path(path)
    if not path.exists():
        raise FileNotFoundError(f"PDF not found: {path}")

    pages: list[Page] = []
    with fitz.open(path) as doc:
        for i, page in enumerate(doc, start=1):
            text = page.get_text("text").strip()
            pages.append(Page(doc_id=path.stem, page_no=i, text=text))
    return pages