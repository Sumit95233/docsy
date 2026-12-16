import re
from dataclasses import dataclass, field

from ..ingestion.schema import Chunk
from ..retrieval.hybrid import HybridRetriever
from .confidence import trust_level
from .llm_client import LLMClient
from .prompts import SYSTEM, build_prompt, clause_label

CITE_BRACKET = re.compile(r"\[([^\]]+)\]")
CLAUSE_ID = re.compile(r"\b(?:\d{1,2}(?:\.[0-9A-Za-z]+)*|p\d+)\b")
NOT_FOUND_MSG = "Mujhe is document mein iska evidence nahi mila."


@dataclass
class Answer:
    text: str
    trust: str
    top_score: float
    citations: list[str] = field(default_factory=list)
    sources: list[Chunk] = field(default_factory=list)


def extract_citations(text: str, allowed: set[str]) -> list[str]:
    """Keep only cited ids that were really retrieved (drops invented ones)."""
    seen: list[str] = []
    for group in CITE_BRACKET.findall(text):
        for cid in CLAUSE_ID.findall(group):
            if cid in allowed and cid not in seen:
                seen.append(cid)
    return seen


class Answerer:
    def __init__(self, retriever: HybridRetriever, llm: LLMClient | None = None) -> None:
        self.retriever = retriever
        self.llm = llm or LLMClient()

    def ask(self, question: str, k: int = 5, language: str = "English") -> Answer:
        top = self.retriever.top_vector_score(question)
        trust = trust_level(top)
        if trust == "low":
            return Answer(NOT_FOUND_MSG, trust, top)

        hits = [c for c, _ in self.retriever.search(question, k=k)]
        reply = self.llm.generate(SYSTEM, build_prompt(question, hits, language))
        if "NOT_FOUND" in reply:
            return Answer(NOT_FOUND_MSG, "low", top)

        allowed = {clause_label(c) for c in hits}
        cites = extract_citations(reply, allowed)
        sources = [c for c in hits if clause_label(c) in cites]
        if not cites and trust == "high":
            trust = "medium"
        return Answer(reply, trust, top, cites, sources)