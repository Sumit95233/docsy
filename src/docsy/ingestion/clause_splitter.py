import re

from .schema import Chunk, Page

# "1. Definitions", "2.1 Waiting period", "4.2.1) Exclusions"
NUMBERED = re.compile(r"^(\d{1,2}(?:\.\d{1,2})*)[.)]?\s+([A-Z].*)$")
# "Clause 14.2: Termination", "Section 3 Payment"
KEYWORD = re.compile(
    r"^(?:Clause|Section|Article)\s+(\d{1,2}(?:\.\d{1,2})*)[.:)]?\s*(.*)$",
    re.IGNORECASE,
)


def match_heading(line: str) -> tuple[str, str] | None:
    """Return (clause_id, heading_text) if the line starts a new clause."""
    for pattern in (NUMBERED, KEYWORD):
        m = pattern.match(line)
        if m:
            return m.group(1), m.group(2).strip()
    return None


def split_into_clauses(pages: list[Page]) -> list[Chunk]:
    """Clause-aware chunking: one chunk per numbered clause."""
    chunks: list[Chunk] = []
    cur: dict | None = None

    def flush() -> None:
        nonlocal cur
        if cur and cur["lines"]:
            idx = len(chunks)
            chunks.append(
                Chunk(
                    doc_id=cur["doc_id"],
                    chunk_id=f"{cur['doc_id']}::{idx}",
                    text="\n".join(cur["lines"]),
                    page_start=cur["page_start"],
                    page_end=cur["page_end"],
                    clause_id=cur["clause_id"],
                    heading=cur["heading"],
                )
            )
        cur = None

    for page in pages:
        for raw in page.text.splitlines():
            line = raw.strip()
            if not line:
                continue
            heading = match_heading(line)
            if heading:
                flush()
                cur = {
                    "doc_id": page.doc_id,
                    "clause_id": heading[0],
                    "heading": heading[1],
                    "page_start": page.page_no,
                    "page_end": page.page_no,
                    "lines": [line],
                }
            else:
                if cur is None:  # text before the first clause (preamble)
                    cur = {
                        "doc_id": page.doc_id,
                        "clause_id": None,
                        "heading": None,
                        "page_start": page.page_no,
                        "page_end": page.page_no,
                        "lines": [],
                    }
                cur["lines"].append(line)
                cur["page_end"] = page.page_no
    flush()
    return chunks