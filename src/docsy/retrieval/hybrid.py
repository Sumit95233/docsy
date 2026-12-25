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

    def search_detailed(
        self, query: str, k: int = 5, pool: int = 20
    ) -> tuple[list[dict], float]:
        """Run hybrid RRF in a single query-encode pass and return rank diagnostics."""
        q_vec = self.embedder.embed_query(query)
        vec = self.store.search(q_vec, pool)
        kw = self.bm25.search(query, pool)
        top_cosine = vec[0][1] if vec else 0.0

        vec_rank = {i: r for r, (i, _) in enumerate(vec, start=1)}
        vec_score = {i: s for i, s in vec}
        kw_rank = {i: r for r, (i, _) in enumerate(kw, start=1)}
        kw_score = {i: s for i, s in kw}

        ranked = rrf([[i for i, _ in vec], [i for i, _ in kw]])
        details: list[dict] = []
        for idx, rrf_score in ranked[:k]:
            cos = vec_score.get(idx)
            if cos is None and len(self.store.vectors) > idx:
                cos = float(self.store.vectors[idx] @ q_vec)
            details.append(
                {
                    "chunk": self.chunks[idx],
                    "rrf_score": float(rrf_score),
                    "vector_rank": vec_rank.get(idx),
                    "vector_score": float(cos) if cos is not None else None,
                    "bm25_rank": kw_rank.get(idx),
                    "bm25_score": float(kw_score[idx]) if idx in kw_score else None,
                }
            )
        return details, float(top_cosine)

    def top_vector_score(self, query: str) -> float:
        """Best cosine similarity. RRF scores are rank-based, so confidence uses this."""
        return self.store.search(self.embedder.embed_query(query), 1)[0][1]