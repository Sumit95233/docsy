import numpy as np


class VectorStore:
    """In-memory cosine search. Vectors are normalized, so dot product = cosine."""

    def __init__(self, vectors: np.ndarray) -> None:
        self.vectors = vectors

    def search(self, query_vec: np.ndarray, k: int = 10) -> list[tuple[int, float]]:
        scores = self.vectors @ query_vec
        order = np.argsort(-scores)[:k]
        return [(int(i), float(scores[i])) for i in order]