from ..ingestion.schema import Chunk

SYSTEM = """You answer questions about a contract or policy document.
Rules:
1. Use ONLY the clauses provided in CONTEXT. Never use outside knowledge.
2. After every claim, cite the clause id in square brackets, e.g. [9.A.2].
3. If the context does not contain the answer, reply exactly: NOT_FOUND
4. Quote numbers, limits, and periods exactly as written.
5. Keep the answer short and in plain language."""


def clause_label(c: Chunk) -> str:
    return c.clause_id or f"p{c.page_start}"


def build_prompt(question: str, chunks: list[Chunk], language: str = "English") -> str:
    context = "\n\n".join(
        f"[{clause_label(c)}] (page {c.page_start})\n{c.text}" for c in chunks
    )
    return (
        f"CONTEXT:\n{context}\n\n"
        f"QUESTION: {question}\n\n"
        f"Answer in {language}. Keep clause ids in [brackets] unchanged."
    )