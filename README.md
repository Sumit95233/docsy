<h1 align="center">📄 Docsy</h1>
<p align="center"><b>Know before you sign.</b></p>
<p align="center">
Citation-grounded RAG for insurance policies, rental agreements and loan documents.<br/>
Finds the exact clause, flags risky terms, and says "I don't know" when evidence is weak.
</p>

![demo](docs/demo.gif)

## Problem
People sign contracts they never read. Waiting periods, sub-limits, exclusions and
cancellation penalties surface only when a claim is rejected. Docsy lets you ask
questions in plain language and answers only from the document, with the clause cited.

## Features
- **Clause-aware chunking** with hierarchical ids (`9.B.4`) instead of fixed-size splits
- **Hybrid retrieval**: BM25 + dense embeddings (bge-small) fused with RRF
- **Grounded answers** with validated citations (invented clause ids are dropped)
- **Abstention**: answers "no evidence found" when the context lacks the answer
- **Risk report**: 10 risk patterns, weighted 0-100 score, per-clause verdicts
- Streamlit UI with source-clause viewer and trust badge

## Results (1 document, self-written questions, so treat as optimistic)

**Retrieval** (n=38 answerable questions)

| Setup | hit@5 | recall@5 | MRR |
|---|---|---|---|
| Vector only | 0.92 | 0.92 | 0.86 |
| BM25 only | 0.97 | 0.97 | 0.90 |
| **Hybrid (RRF)** | **1.00** | **0.99** | **0.93** |

**Answer quality** (n=46: 38 answerable, 8 unanswerable)

| Metric | Result |
|---|---|
| Correct refusal on unanswerable | 8/8 |
| False refusal on answerable | 0/38 |
| Answers with a valid citation | 37/38 |

## Architecture
`PDF -> header/footer strip -> clause splitter -> hybrid index (BM25 + vectors)
-> RRF retrieve -> grounded prompt (Gemini) -> citation validation -> trust badge`

## Run locally
```bash
python -m venv .venv && .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env        # add GEMINI_API_KEY
set PYTHONPATH=src
streamlit run app.py
python eval/run_eval.py     # retrieval ablation
python eval/run_abstain.py  # abstention eval
```

## What failed and what I learned
See [docs/lessons_learned.md](docs/lessons_learned.md): flat clause ids, vector-only
misses on legal wording, cosine similarity unable to decide abstention, LLM citation
format drift, provider 503s.

## Limitations and future work
- Evaluated on one document with questions I wrote; needs independent questions
- Digital PDFs only (no OCR yet), English-first
- Multi-part questions are not split into sub-questions
- Risk verdicts are LLM judgement, not legal advice
- Planned: reranker, document comparison, local (Ollama) privacy mode