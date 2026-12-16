import json
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, "src")

from docsy.generation.answerer import NOT_FOUND_MSG, Answerer  # noqa: E402
from docsy.ingestion.clause_splitter import split_into_clauses  # noqa: E402
from docsy.ingestion.loader import load_pdf  # noqa: E402
from docsy.retrieval.hybrid import HybridRetriever  # noqa: E402

PDF = "data/samples/health_insurance_policy.pdf"
QA = json.loads(Path("data/eval/qa_pairs.json").read_text(encoding="utf-8"))
QUICK = "--quick" in sys.argv
WORKERS = 3  # parallel LLM calls; lower to 2 if you see 429 errors


def log(msg: str) -> None:
    print(msg, flush=True)


def main() -> None:
    items = QA[:6] + QA[-3:] if QUICK else QA
    log(f"Running {len(items)} questions ({'quick' if QUICK else 'full'} mode)...")

    pages = load_pdf(PDF, skip_pages={15, 16, 17, 18, 19})
    bot = Answerer(HybridRetriever(split_into_clauses(pages)))

    def ask_one(item):
        err = None
        for attempt in range(3):
            try:
                return item, bot.ask(item["q"]), None
            except Exception as e:
                err = e
                time.sleep(3 * (attempt + 1))
        return item, None, err

    with ThreadPoolExecutor(max_workers=WORKERS) as pool:
        results = list(pool.map(ask_one, items))

    rows = []
    for n, (item, ans, err) in enumerate(results, start=1):
        if err:
            log(f"[{n}/{len(items)}] ERROR | {item['q']} | {str(err)[:100]}")
            continue
        refused = ans.text == NOT_FOUND_MSG
        rows.append((item, ans, refused))
        log(f"[{n}/{len(items)}] {'REFUSED' if refused else 'ANSWER '} | {item['q']}")

    unans = [r for r in rows if not r[0]["answerable"]]
    answ = [r for r in rows if r[0]["answerable"]]
    correct_refusal = sum(r[2] for r in unans)
    false_refusal = sum(r[2] for r in answ)
    answered = [r for r in answ if not r[2]]
    cited = sum(1 for r in answered if r[1].citations)

    log("\n--- Results ---")
    log(f"Correct refusal (unanswerable): {correct_refusal}/{len(unans)}")
    log(f"False refusal (answerable):     {false_refusal}/{len(answ)}")
    log(f"Answers with valid citation:    {cited}/{len(answered)}")

    log("\nWrongly answered unanswerable:")
    for item, ans, refused in unans:
        if not refused:
            log(f"  {item['q']} -> {ans.text[:120]!r}")

    log("\nWrongly refused answerable:")
    for item, ans, refused in answ:
        if refused:
            log(f"  {item['q']}")

    log("\nAnswered but no valid citation:")
    for item, ans, refused in answ:
        if not refused and not ans.citations:
            log(f"  {item['q']} -> {ans.text[:200]!r}")


if __name__ == "__main__":
    main()