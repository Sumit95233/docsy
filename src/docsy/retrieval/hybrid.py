from ..ingestion.schema import Chunk
from .bm25 import BM25Index
from .embedder import Embedder
from .vector_store import VectorStore


def rrf(rankings: list[list[int]], k: int = 60) -> list[tuple[int, float]]:
    """Reciprocal Rank Fusion: merge ranked id lists using ranks only."""
    scores: dict[int, float] = {}
    for ranking in rankings:
        for rank, idx in enumerate(ranking, start=1):
            scores[idx] = scores.get(idx, 0.0) + 1.0 / (k + rank)
    return sorted(scores.items(), key=lambda x: -x[1])


def chunk_text_for_index(c: Chunk) -> str:
    """Prepend id + heading so clause context is searchable."""
    head = f"[{c.clause_id}] {c.heading}\n" if c.clause_id else ""
    return head + c.text


class HybridRetriever:
    def __init__(self, chunks: list[Chunk], embedder: Embedder | None = None) -> None:
        self.chunks = chunks
        self.embedder = embedder or Embedder()
        texts = [chunk_text_for_index(c) for c in chunks]
        self.store = VectorStore(self.embedder.embed_passages(texts))
        self.bm25 = BM25Index(texts)

    def search(
        self, query: str, k: int = 5, mode: str = "hybrid", pool: int = 20
    ) -> list[tuple[Chunk, float]]:
        """mode: 'vector' | 'bm25' | 'hybrid' (modes exist for ablations)."""
        vec = self.store.search(self.embedder.embed_query(query), pool)
        kw = self.bm25.search(query, pool)
        if mode == "vector":
            ranked = vec
        elif mode == "bm25":
            ranked = kw
        else:
            ranked = rrf([[i for i, _ in vec], [i for i, _ in kw]])
        return [(self.chunks[i], s) for i, s in ranked[:k]]

    def top_vector_score(self, query: str) -> float:
        """Best cosine similarity. RRF scores are rank-based, so confidence uses this."""
        return self.store.search(self.embedder.embed_query(query), 1)[0][1]