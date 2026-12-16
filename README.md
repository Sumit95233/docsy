<div align="center">

# 📄 Docsy

### Know before you sign.

**Citation-grounded RAG for insurance policies, rental agreements and loan documents.**
Finds the exact clause, flags risky terms, and says *"I don't know"* when the evidence isn't there.

![Python](https://img.shields.io/badge/python-3.12+-blue)
![Streamlit](https://img.shields.io/badge/UI-Streamlit-ff4b4b)
![Tests](https://img.shields.io/badge/tests-pytest-green)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

[**Live demo**](TODO-your-deployed-link) · [**Lessons learned**](docs/lessons_learned.md) · [**Eval results**](#-results)

![Docsy demo](docs/demo.gif)

</div>

---

## 🎯 The problem

Most people sign insurance policies, rent agreements and loan terms **without reading them**.
Waiting periods, sub-limits, exclusions and cancellation penalties only surface when a claim is rejected.

Generic "chat with your PDF" tools make this worse: they **hallucinate confidently** and give no way to verify.

**Docsy answers only from the document, shows the exact clause as proof, and refuses when it can't find evidence.**

## ✨ What it does

| | Feature | Why it matters |
|---|---|---|
| 🔍 | **Ask in plain language** | "Is knee replacement covered?" → answer + clause `[9.A.2]` |
| 📌 | **Verifiable citations** | Every cited clause id is checked against retrieved clauses; invented ids are dropped |
| 🚫 | **Abstention** | If the document lacks the answer, Docsy says so instead of guessing |
| 🚩 | **Risk report** | 10 risk patterns, weighted 0-100 score, per-clause verdicts (🔴🟡🟢) |
| 🟢 | **Trust badge** | Every answer shows retrieval confidence |
| 🌐 | **English / Hindi / Hinglish** answers | Output language toggle |

## 🧠 What makes it different

1. **Clause-aware chunking** instead of fixed-size splits. Legal numbering resets inside sections (`1.` appears under 8, 9, 21...), so Docsy builds hierarchical ids like `8.A.1.2` and `9.B.4`, giving unambiguous citations.
2. **Hybrid retrieval**: BM25 catches exact legal terms ("sub-limit", "waiting period"), dense embeddings catch paraphrases. Fused with **Reciprocal Rank Fusion**.
3. **Abstention that actually works**: cosine similarity cannot separate relevant from irrelevant queries (0.66 vs 0.62 in my tests), so refusal is decided by the LLM's `NOT_FOUND` signal over retrieved evidence.
4. **Measured, not guessed**: retrieval and abstention are evaluated on a labelled question set, with ablations.

## 🏗️ Architecture

```mermaid
flowchart LR
    A[PDF] --> B[Strip headers/footers]
    B --> C[Clause-aware splitter<br/>hierarchical ids]
    C --> D[BM25 index]
    C --> E[Dense vectors<br/>bge-small]
    Q[Question] --> D
    Q --> E
    D --> F[RRF fusion]
    E --> F
    F --> G[Grounded prompt<br/>Gemini]
    G --> H[Citation validation]
    H --> I[Answer + clause + trust badge]
    C --> J[Risk analyzer<br/>10 patterns]
    J --> K[Risk score 0-100]
```

## 📊 Results

> ⚠️ **Honest caveat:** 1 document, questions and gold labels written by me. Numbers show *relative* differences between methods, not absolute real-world accuracy.

**Retrieval ablation** (n = 38 answerable questions)

| Setup | hit@5 | recall@5 | MRR |
|---|---|---|---|
| Vector only | 0.92 | 0.92 | 0.86 |
| BM25 only | 0.97 | 0.97 | 0.90 |
| **Hybrid (RRF)** | **1.00** | **0.99** | **0.93** |

**Answer quality** (n = 46: 38 answerable, 8 unanswerable)

| Metric | Result |
|---|---|
| Correct refusal on unanswerable questions | **8 / 8** |
| False refusal on answerable questions | **0 / 38** |
| Answers with a valid citation | **37 / 38** |

**Example of why hybrid wins:** for *"Is knee replacement covered?"*, vector-only ranked irrelevant clauses first, BM25 found the exact term, and hybrid put the correct waiting-period clause on top.

## 🚀 Quick start

```bash
git clone https://github.com/Sumit95233/docsy.git
cd docsy
python -m venv .venv
.venv\Scripts\activate          # Windows  (Mac/Linux: source .venv/bin/activate)
pip install -r requirements.txt
```

Create a `.env` file (never commit it):

```
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-2.5-flash
```

Run:

```powershell
$env:PYTHONPATH="src"           # Mac/Linux: export PYTHONPATH=src
streamlit run app.py
```

Evaluate:

```bash
python eval/run_eval.py         # retrieval ablation (no API key needed)
python eval/run_abstain.py      # refusal + citation validity (uses Gemini)
pytest                          # unit tests
```

## 📁 Project structure

```
docsy/
├── app.py                      # Streamlit UI (Risk report + Ask tabs)
├── src/docsy/
│   ├── ingestion/              # PDF loader, clause splitter, fixed chunker (baseline)
│   ├── retrieval/              # BM25, vector store, hybrid RRF
│   ├── generation/             # prompts, LLM client, answerer, confidence
│   └── risk/                   # risk patterns (YAML) + analyzer
├── eval/                       # metrics, retrieval + abstention evaluation
├── data/eval/qa_pairs.json     # labelled question set
├── docs/lessons_learned.md     # what failed and how I fixed it
└── tests/
```

## 🔧 What failed, and what I learned

The full write-up is in [docs/lessons_learned.md](docs/lessons_learned.md). Highlights:

- **Flat clause ids broke on a real policy:** id `1` appeared 4 times because numbering resets per section. Fixed with a hierarchy-aware parser.
- **Repeated headers/footers leaked into chunks:** stripped lines repeated on more than half the pages.
- **Vector-only search missed legal wording:** "knee replacement" vs "Joint Replacement". Fixed with hybrid search.
- **Similarity scores can't decide abstention:** moved the decision to the LLM over retrieved evidence.
- **LLM citation format drifted:** `[9.A.2, 9.A.2.vi (Table A)]` broke a strict regex. Now parsed and validated against retrieved ids.
- **Provider 503s:** added exponential-backoff retries.

## ⚠️ Limitations and roadmap

- Evaluated on one document with self-written questions; next step is independent questions on more documents
- Digital PDFs only (OCR planned), English-first
- Multi-part questions are not split into sub-questions yet
- Risk verdicts are LLM judgement, **not legal advice**
- Free Gemini tier: do not upload personal or confidential documents

**Roadmap:** cross-encoder reranker · document comparison · local privacy mode (Ollama) · OCR + Hindi documents · rental and loan agreement test sets

## 🛠️ Tech stack

Python · PyMuPDF · rank-bm25 · sentence-transformers (bge-small) · Gemini API · Streamlit · pytest

## 📄 License

MIT