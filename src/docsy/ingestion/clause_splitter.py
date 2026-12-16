import re

from .schema import Chunk, Page

# "9. What...", "9) What...", "2.1 Initial...", "14.2 Term..."
# A plain number needs a "." or ")" so lines like "2 Lakhs" don't match.
NUMBERED = re.compile(
    r"^(\d{1,2}(?:\.\d{1,2})+|\d{1,2}(?=[.)]))[.)]?\s+([A-Z(0-9].*)$"
)
KEYWORD = re.compile(
    r"^(?:Clause|Section|Article)\s+(\d{1,2}(?:\.\d{1,2})*)[.:)]?\s*(.*)$",
    re.IGNORECASE,
)
LETTERED = re.compile(r"^([A-Z])\.\s+([A-Z].*)$")
ROMAN = re.compile(r"^(?:i{1,3}|iv|v|vi{0,3}|ix|x)[.)]\s", re.IGNORECASE)


def match_heading(line: str) -> tuple[str, str, str] | None:
    """Return (kind, raw_id, heading) if the line starts a new clause."""
    if ROMAN.match(line):
        return None
    m = LETTERED.match(line)
    if m:
        return "letter", m.group(1), m.group(2).strip()
    for pattern in (NUMBERED, KEYWORD):
        m = pattern.match(line)
        if m:
            return "number", m.group(1), m.group(2).strip()
    return None


class _Ids:
    """Tracks section -> letter -> item, e.g. 9.B.4."""

    def __init__(self) -> None:
        self.section = 0
        self.letter: str | None = None
        self.last_item = 0

    def next_id(self, kind: str, raw: str) -> str:
        if kind == "letter":
            self.letter = raw
            self.last_item = 0
            return f"{self.section}.{raw}" if self.section else raw

        if "." in raw:  # dotted ids like 1.1 or 14.2
            if self.section and raw.split(".")[0] == str(self.section):
                return raw
            prefix = f"{self.section}." if self.section else ""
            mid = f"{self.letter}." if self.letter else ""
            return f"{prefix}{mid}{raw}"

        n = int(raw)
        # 1) continues the item list inside a lettered block
        if self.letter and n == self.last_item + 1:
            self.last_item = n
            return f"{self.section}.{self.letter}.{n}"
        # 2) first number seen, or the next top-level section
        if self.section == 0 or n == self.section + 1:
            self.section, self.letter, self.last_item = n, None, 0
            return str(n)
        # 3) otherwise an item inside the current section
        self.last_item = n
        if self.letter:
            return f"{self.section}.{self.letter}.{n}"
        return f"{self.section}.{n}"


def split_into_clauses(pages: list[Page]) -> list[Chunk]:
    """Clause-aware chunking with hierarchical ids like 9.B.4."""
    chunks: list[Chunk] = []
    ids = _Ids()
    cur: dict | None = None

    def flush() -> None:
        nonlocal cur
        if cur and cur["lines"]:
            chunks.append(
                Chunk(
                    doc_id=cur["doc_id"],
                    chunk_id=f"{cur['doc_id']}::{len(chunks)}",
                    text="\n".join(cur["lines"]),
                    page_start=cur["page_start"],
                    page_end=cur["page_end"],
                    clause_id=cur["clause_id"],
                    heading=cur["heading"],
                )
            )
        cur = None

    def start(page: Page, clause_id, heading, line) -> None:
        nonlocal cur
        cur = {
            "doc_id": page.doc_id,
            "clause_id": clause_id,
            "heading": heading,
            "page_start": page.page_no,
            "page_end": page.page_no,
            "lines": [line] if line else [],
        }

    for page in pages:
        for raw in page.text.splitlines():
            line = raw.strip()
            if not line:
                continue
            h = match_heading(line)
            if h:
                flush()
                kind, raw_id, heading = h
                start(page, ids.next_id(kind, raw_id), heading, line)
            else:
                if cur is None:
                    start(page, None, None, None)
                cur["lines"].append(line)
                cur["page_end"] = page.page_no
    flush()
    return chunks