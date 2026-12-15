from dataclasses import dataclass, asdict


@dataclass
class Page:
    doc_id: str
    page_no: int
    text: str


@dataclass
class Chunk:
    doc_id: str
    chunk_id: str
    text: str
    page_start: int
    page_end: int
    clause_id: str | None = None
    heading: str | None = None

    def to_dict(self) -> dict:
        return asdict(self)