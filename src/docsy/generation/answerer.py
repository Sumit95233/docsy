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
NOT_FOUND_BY_LANG = {
    "English": "I could not find supporting evidence for this in the document.",
    "Hindi": "मुझे इस दस्तावेज़ में इसका प्रमाण नहीं मिला।",
    "Hinglish": NOT_FOUND_MSG,
}


@dataclass
class Answer:
    text: str
    trust: str
    top_score: float
    citations: list[str] = field(default_factory=list)
    sources: list[Chunk] = field(default_factory=list)
    retrieved: list[Chunk] = field(default_factory=list)
    dropped_citations: list[str] = field(default_factory=list)
    trace: list[dict] = field(default_factory=list)
    abstained: bool = False
    abstain_reason: str = ""


def _parse_citations(text: str, allowed: set[str]) -> tuple[list[str], list[str]]:
    """Split bracketed clause ids into verified (retrieved) and dropped (ungrounded)."""
    valid: list[str] = []
    dropped: list[str] = []
    for group in CITE_BRACKET.findall(text):
        for cid in CLAUSE_ID.findall(group):
            if cid in allowed:
                if cid not in valid:
                    valid.append(cid)
            elif cid not in dropped:
                dropped.append(cid)
    return valid, dropped


def extract_citations(text: str, allowed: set[str]) -> list[str]:
    """Keep only cited ids that were really retrieved (drops invented ones)."""
    valid, _ = _parse_citations(text, allowed)
    return valid


class Answerer:
    def __init__(self, retriever: HybridRetriever, llm: LLMClient | None = None) -> None:
        self.retriever = retriever
        self.llm = llm or LLMClient()

    def ask(self, question: str, k: int = 5, language: str = "English") -> Answer:
        details, top = self.retriever.search_detailed(question, k=k)
        hits = [d["chunk"] for d in details]
        trust = trust_level(top)
        not_found = NOT_FOUND_BY_LANG.get(language, NOT_FOUND_MSG)

        if trust == "low":
            return Answer(
                text=not_found,
                trust=trust,
                top_score=top,
                retrieved=hits,
                trace=details,
                abstained=True,
                abstain_reason="Similarity fell below the minimum retrieval floor.",
            )

        reply = self.llm.generate(SYSTEM, build_prompt(question, hits, language))
        if "NOT_FOUND" in reply:
            return Answer(
                text=not_found,
                trust="low",
                top_score=top,
                retrieved=hits,
                trace=details,
                abstained=True,
                abstain_reason="The retrieved clauses did not contain enough evidence.",
            )

        allowed = {clause_label(c) for c in hits}
        cites, dropped = _parse_citations(reply, allowed)
        sources = [c for c in hits if clause_label(c) in cites]
        if not cites and trust == "high":
            trust = "medium"
        return Answer(
            text=reply,
            trust=trust,
            top_score=top,
            citations=cites,
            sources=sources,
            retrieved=hits,
            dropped_citations=dropped,
            trace=details,
        )
