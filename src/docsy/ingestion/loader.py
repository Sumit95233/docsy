from collections import Counter
from pathlib import Path

import pymupdf as fitz

from .schema import Page


def _strip_repeated_lines(pages: list[Page], threshold: float = 0.5) -> list[Page]:
    """Remove lines (headers/footers) that appear on more than `threshold` of pages."""
    if len(pages) < 3:
        return pages
    counts: Counter[str] = Counter()
    for p in pages:
        for line in {ln.strip() for ln in p.text.splitlines() if ln.strip()}:
            counts[line] += 1
    limit = len(pages) * threshold
    repeated = {line for line, n in counts.items() if n > limit}

    cleaned = []
    for p in pages:
        kept = [ln for ln in p.text.splitlines() if ln.strip() not in repeated]
        cleaned.append(Page(p.doc_id, p.page_no, "\n".join(kept).strip()))
    return cleaned


def _is_page_number_line(line: str) -> bool:
    # "1 | P a g e" footers differ on every page, so remove them by pattern
    return "|Page" in line.replace(" ", "")


def load_pdf(
    path: str | Path,
    skip_pages: set[int] | None = None,
    strip_headers: bool = True,
) -> list[Page]:
    """Read a digital PDF and return page-wise text with page numbers."""
    path = Path(path)
    if not path.exists():
        raise FileNotFoundError(f"PDF not found: {path}")

    skip_pages = skip_pages or set()
    pages: list[Page] = []
    with fitz.open(path) as doc:
        for i, page in enumerate(doc, start=1):
            if i in skip_pages:
                continue
            text = page.get_text("text").strip()
            pages.append(Page(doc_id=path.stem, page_no=i, text=text))

    if strip_headers:
        pages = _strip_repeated_lines(pages)
        pages = [
            Page(
                p.doc_id,
                p.page_no,
                "\n".join(
                    ln for ln in p.text.splitlines() if not _is_page_number_line(ln)
                ),
            )
            for p in pages
        ]
    return pages