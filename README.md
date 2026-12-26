<div align="center">

<img src="docs/banner.png" alt="Docsy" width="100%"/>

# 📄 Docsy

### Know before you sign.

**Citation-grounded RAG for insurance policies, rental agreements and loan documents.**
Finds the exact clause, flags risky terms, and says *"I don't know"* when the evidence isn't there.

![Python](https://img.shields.io/badge/python-3.11+-3776AB?logo=python&logoColor=white)
![Next.js](https://img.shields.io/badge/frontend-Next.js%2016-000000?logo=nextdotjs&logoColor=white)
![FastAPI](https://img.shields.io/badge/backend-FastAPI-009688?logo=fastapi&logoColor=white)
![Gemini](https://img.shields.io/badge/LLM-Gemini-4285F4?logo=google&logoColor=white)
![Tests](https://img.shields.io/badge/tests-pytest-0A9EDC?logo=pytest&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

[**🚀 Live demo (Vercel + Railway)**](https://docsy-ivory.vercel.app) · [**🔌 API health**](https://docsy-api-production.up.railway.app/api/health) · [**📊 Results**](#-results) · [**🧠 Lessons learned**](docs/lessons_learned.md)

<img src="docs/demo.gif" alt="Docsy demo" width="85%"/>

</div>

---

## 🎯 The problem

Most people sign insurance policies, rent agreements and loan terms **without reading them**.
Waiting periods, sub-limits, exclusions and cancellation penalties only surface when a claim is rejected.

Generic "chat with your PDF" tools make it worse: they **hallucinate confidently** and give you no way to verify.

> **Docsy answers only from the document, shows the exact clause as proof, and refuses when it can't find evidence.**

## ✨ Features

| | Feature | What you get |
|---|---|---|
| 🔐 | **Login-first Auth & Saved Library** | Mandatory sign-in gate with single-viewport `/login` & `/register`, live preview tabs, scrypt hashing, HS256 JWT sessions, 24h guest demo session, and SQLite history |
| ⌘ | **Command Palette & Shortcuts** | Press `Cmd/Ctrl+K` to jump across views, actions, or any clause instantly; `1–4` switch tabs, `?` shows shortcuts |
| 🔍 | **Ask in plain language** | "Is knee replacement covered?" → answer + clickable clause `[9.A.2]` |
| 📌 | **Verified citations** | Every cited clause id is checked against retrieved clauses; invented ids are dropped |
| 🚫 | **Abstention** | If the document lacks the answer, Docsy says so instead of guessing |
| 🚩 | **Risk report + Radar** | 10 risk patterns, weighted 0-100 gauge, donut, stacked bar & **Radar chart**, per-clause verdicts |
| ⚠️ | **"Check these first"** | Top red flags surfaced at a glance with instant Inspect PDF & Ask AI actions |
| 🟢 | **Trust badge + RRF trace** | Live Vector rank, Cosine, BM25 rank, and RRF breakdown on every answer |
| 🖍️ | **Evidence highlight** | Keywords highlighted both in clause text and directly on rendered PDF pages |
| 🗂️ | **Clause explorer & Search Lab** | Instant search across clauses + zero-API Vector vs BM25 vs Hybrid comparison |
| 🌐 | **English / Hindi / Hinglish** | Output language toggle synced to account preferences |
| ⬇️ | **Multi-format exports** | Download Risk report (`.md` / `.json`), Executive Brief copy, Review Checklist (`.md`), Chat (`.md`), and Clause index (`.csv`) |
| ⚖️ | **Compare two PDFs** | Zero-LLM side-by-side diff across 16 contract/policy topics with extracted numbers |
| 🔖 | **Bookmarks & Key Numbers** | Auto-extracted deadlines/percentages/amounts + saved clause bookmarks with personal review notes |

## 🧠 What makes it different

1. **Clause-aware chunking, not fixed-size splits.** Legal numbering resets inside sections (`1.` appears under sections 8, 9, 21...), so Docsy builds hierarchical ids like `8.A.1.2` and `9.B.4` for unambiguous citations.
2. **Hybrid retrieval.** BM25 catches exact legal terms ("sub-limit", "waiting period"); dense embeddings catch paraphrases. Fused with **Reciprocal Rank Fusion**.
3. **Abstention that works.** Cosine similarity could not separate relevant from irrelevant queries (0.66 vs 0.62 in my tests), so the refusal decision comes from the LLM's `NOT_FOUND` signal over retrieved evidence.
4. **Measured, not guessed.** Retrieval and abstention are evaluated on a labelled question set, with ablations.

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
    C --> J[Risk analyzer<br/>10 patterns, 1 LLM call]
    J --> K[Risk score 0-100]
```

## 📊 Results

> ⚠️ **Honest caveat:** 1 document, with questions and gold labels written by me. These numbers show *relative* differences between methods, not absolute real-world accuracy.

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

**Why hybrid wins, a real example:** for *"Is knee replacement covered?"* vector-only ranked irrelevant clauses first, BM25 matched the exact term, and hybrid put the correct waiting-period clause on top.

## 🚀 Deployment & Quick start

**Live production stack (decoupled):**
- **Frontend:** [docsy-ivory.vercel.app](https://docsy-ivory.vercel.app) — Next.js 16 + TypeScript + Tailwind v4 + Recharts (`web/`) on **Vercel**
- **Backend API:** [docsy-api-production.up.railway.app](https://docsy-api-production.up.railway.app/api/health) — FastAPI + PyMuPDF + CPU PyTorch (`bge-small-en-v1.5` pre-cached in Docker) on **Railway**
- **Set `GEMINI_API_KEY`** in the Railway `docsy-api` service Variables to enable live AI risk scans and Q&A. Clauses Explorer, Hybrid Search Lab, and highlighted PDF page rendering work without an API key.

**Run locally (full stack):**

```bash
git clone https://github.com/Sumit95233/docsy.git
cd docsy
python -m venv .venv
.venv\Scripts\activate          # Mac/Linux: source .venv/bin/activate
pip install -r requirements-api.txt
```

Create `.env` (never commit it):

```
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-2.5-flash
```

Start the FastAPI backend:

```bash
uvicorn api.main:app --reload --port 8000
```

Start the Next.js frontend (in a second terminal):

```bash
cd web
npm install
npm run dev
```

*(Legacy Streamlit UI is also still available via `streamlit run app.py` with `requirements.txt`.)*

Evaluate:

```bash
python eval/run_eval.py         # retrieval ablation (no API key needed)
python eval/run_abstain.py      # refusal + citation validity (uses Gemini)
pytest                          # unit tests
```

## 📁 Project structure

```
docsy/
├── web/                        # Next.js 16 + Tailwind v4 + Recharts frontend (Vercel)
├── api/main.py                 # FastAPI backend API (Railway, Dockerfile)
├── app.py                      # Legacy Streamlit UI (kept intact)
├── src/docsy/
│   ├── ingestion/              # PDF loader, clause splitter, fixed chunker (baseline)
│   ├── retrieval/              # BM25, vector store, hybrid RRF (+ rank traces)
│   ├── generation/             # prompts, LLM client, answerer, confidence
│   ├── risk/                   # risk patterns (YAML) + analyzer
│   └── pdf_viewer.py           # PyMuPDF page PNG renderer with keyword highlights
├── eval/                       # metrics, retrieval and abstention evaluation
├── data/eval/qa_pairs.json     # labelled question set
├── docs/lessons_learned.md     # what failed and how I fixed it
└── tests/
```

## 🔧 What failed, and what I learned

Full write-up: [docs/lessons_learned.md](docs/lessons_learned.md). Highlights:

- **Flat clause ids broke on a real policy:** id `1` appeared 4 times because numbering resets per section. Fixed with a hierarchy-aware parser.
- **Repeated headers/footers leaked into chunks:** stripped lines repeated on more than half the pages.
- **Vector-only search missed legal wording** ("knee replacement" vs "Joint Replacement"). Fixed with hybrid search.
- **Similarity scores can't decide abstention.** Moved the decision to the LLM over retrieved evidence.
- **LLM citation format drifted** (`[9.A.2, 9.A.2.vi (Table A)]`) and broke a strict regex. Now parsed and validated against retrieved ids.
- **Provider 503s:** added exponential-backoff retries.
- **Risk score varies between runs** (61 vs 45 in my tests) because it is LLM judgement. Verdicts are cached per document in the UI.

## ⚠️ Limitations and roadmap

- Evaluated on one document with self-written questions; next: independent questions on more documents
- Digital PDFs only (OCR planned), English-first
- Multi-part questions are not split into sub-questions yet
- Risk verdicts are LLM judgement, **not legal advice**
- Free Gemini tier: do not upload personal or confidential documents

**Roadmap:** cross-encoder reranker · two-document comparison · local privacy mode (Ollama) · OCR + Hindi documents · rental and loan agreement test sets · stable risk score via majority vote

## 🛠️ Tech stack

Python · PyMuPDF · rank-bm25 · sentence-transformers (bge-small) · Gemini API · Streamlit · pytest

## 📄 License

MIT