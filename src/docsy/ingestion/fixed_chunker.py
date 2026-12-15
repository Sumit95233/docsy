from .schema import Chunk, Page


def fixed_chunks(pages: list[Page], size: int = 200, overlap: int = 40) -> list[Chunk]:
    """Naive word-based chunking. Used only as the baseline in ablations."""
    words: list[tuple[str, int]] = []
    for page in pages:
        words.extend((w, page.page_no) for w in page.text.split())
    if not words:
        return []

    doc_id = pages[0].doc_id
    step = size - overlap
    chunks: list[Chunk] = []
    start = 0
    while start < len(words):
        end = min(start + size, len(words))
        part = words[start:end]
        chunks.append(
            Chunk(
                doc_id=doc_id,
                chunk_id=f"{doc_id}::fixed{len(chunks)}",
                text=" ".join(w for w, _ in part),
                page_start=part[0][1],
                page_end=part[-1][1],
            )
        )
        if end >= len(words):
            break
        start += step
    return chunks