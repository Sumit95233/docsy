import json
import sys
from pathlib import Path

sys.path.insert(0, "src")
sys.path.insert(0, ".")

from eval.metrics import hit_at_k, recall_at_k, reciprocal_rank  # noqa: E402
from docsy.ingestion.clause_splitter import split_into_clauses  # noqa: E402
from docsy.ingestion.loader import load_pdf  # noqa: E402
from docsy.retrieval.hybrid import HybridRetriever  # noqa: E402

PDF = "data/samples/health_insurance_policy.pdf"
QA = json.loads(Path("data/eval/qa_pairs.json").read_text(encoding="utf-8"))
ANSWERABLE = [x for x in QA if x["answerable"]]
SKIP = {15, 16, 17, 18, 19}


def evaluate(retriever, mode, k=5):
    hits, recs, rrs, misses = [], [], [], []
    for item in ANSWERABLE:
        ranked = [c.clause_id or "" for c, _ in retriever.search(item["q"], k=10, mode=mode)]
        h = hit_at_k(ranked, item["gold"], k)
        hits.append(h)
        recs.append(recall_at_k(ranked, item["gold"], k))
        rrs.append(reciprocal_rank(ranked, item["gold"]))
        if h == 0:
            misses.append((item["q"], item["gold"], ranked[:5]))
    n = len(ANSWERABLE)
    return {"hit@5": sum(hits) / n, "recall@5": sum(recs) / n, "mrr": sum(rrs) / n}, misses


def main():
    pages = load_pdf(PDF, skip_pages=SKIP)
    retriever = HybridRetriever(split_into_clauses(pages))

    print(f"\nAnswerable questions: {len(ANSWERABLE)}\n")
    print(f"{'setup':28} {'hit@5':>7} {'recall@5':>9} {'mrr':>7}")
    all_misses = {}
    for mode in ("vector", "bm25", "hybrid"):
        m, misses = evaluate(retriever, mode)
        all_misses[mode] = misses
        print(f"clause chunks + {mode:8}   {m['hit@5']:7.2f} {m['recall@5']:9.2f} {m['mrr']:7.2f}")

    print("\nHybrid misses (check gold ids):")
    for q, gold, got in all_misses["hybrid"]:
        print(f"  {q} | gold={gold} | got={got}")


main()