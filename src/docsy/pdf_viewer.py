import re

import pymupdf as fitz


def parse_skip_pages(spec: str, total_pages: int) -> set[int]:
    """Parse expressions like '15-19, 2' into valid 1-based page numbers."""
    skipped: set[int] = set()
    for part in re.split(r"[,\s]+", spec.strip()):
        if not part:
            continue
        if "-" in part:
            bounds = part.split("-", 1)
            if bounds[0].isdigit() and bounds[1].isdigit():
                start, end = int(bounds[0]), int(bounds[1])
                if start > end:
                    start, end = end, start
                for p in range(start, end + 1):
                    if 1 <= p <= total_pages:
                        skipped.add(p)
        elif part.isdigit():
            p = int(part)
            if 1 <= p <= total_pages:
                skipped.add(p)
    return skipped


def get_pdf_meta(pdf_bytes: bytes) -> dict:
    """Read lightweight PDF metadata without indexing text."""
    with fitz.open(stream=pdf_bytes, filetype="pdf") as doc:
        meta = doc.metadata or {}
        return {
            "page_count": len(doc),
            "size_kb": round(len(pdf_bytes) / 1024, 1),
            "title": (meta.get("title") or "").strip(),
        }


def detect_doc_type(text_sample: str) -> str:
    """Heuristically classify document genre to tailor starter questions."""
    sample = text_sample[:14000].lower()
    scores = {
        "health_insurance": sum(
            sample.count(w)
            for w in ("insured", "sum insured", "hospitalization", "waiting period", "deductible", "claim", "policy", "maternity")
        ),
        "rental_lease": sum(
            sample.count(w)
            for w in ("tenant", "landlord", "lessor", "lessee", "security deposit", "lease", "premises", "rent")
        ),
        "loan_credit": sum(
            sample.count(w)
            for w in ("borrower", "lender", "emi", "interest rate", "prepayment", "foreclosure", "loan", "collateral")
        ),
    }
    best, count = max(scores.items(), key=lambda kv: kv[1])
    return best if count >= 3 else "general"


def render_page_png(
    pdf_bytes: bytes,
    page_no: int,
    highlight_terms: tuple[str, ...] = (),
    zoom: float = 1.6,
) -> bytes:
    """Render a 1-based PDF page to PNG bytes with optional keyword highlight overlays."""
    with fitz.open(stream=pdf_bytes, filetype="pdf") as doc:
        if not (1 <= page_no <= len(doc)):
            raise ValueError(f"Page {page_no} out of range (1-{len(doc)})")
        page = doc[page_no - 1]
        if highlight_terms:
            shape = page.new_shape()
            drawn = 0
            for term in sorted({t.strip() for t in highlight_terms if len(t.strip()) >= 3}, key=len, reverse=True):
                if drawn >= 45:
                    break
                for rect in page.search_for(term)[:10]:
                    padded = fitz.Rect(rect.x0 - 1, rect.y0 - 0.5, rect.x1 + 1, rect.y1 + 0.5)
                    shape.draw_rect(padded)
                    drawn += 1
                    if drawn >= 45:
                        break
            if drawn:
                shape.finish(
                    fill=(1.0, 0.80, 0.12),
                    fill_opacity=0.32,
                    color=(0.85, 0.52, 0.0),
                    width=0.45,
                )
                shape.commit()
        pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False)
        return pix.tobytes("png")
