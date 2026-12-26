<div align="center">

<img src="docs/banner.png" alt="DocSy — Understand any PDF before you sign" width="100%"/>

# DocSy

### Understand any PDF before you sign.

**Citation-grounded Hybrid RAG for insurance policies, rental leases, loan agreements, and offer letters.**  
Spots hidden fine-print traps, answers in **English / Hindi / Hinglish** with exact page proof, compares two PDFs side-by-side, and honestly says *"I don't know"* when evidence isn't there.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-docsy--ivory.vercel.app-10B981?style=for-the-badge&logo=vercel&logoColor=white)](https://docsy-ivory.vercel.app)
[![API Health](https://img.shields.io/badge/API-Railway%20FastAPI-0EA5E9?style=for-the-badge&logo=fastapi&logoColor=white)](https://docsy-api-production.up.railway.app/api/health)
[![Next.js 16](https://img.shields.io/badge/Frontend-Next.js%2016-0F172A?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Gemini 2.5 Flash](https://img.shields.io/badge/LLM-Gemini%202.5%20Flash-38BDF8?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)

![Python](https://img.shields.io/badge/python-3.11+-3776AB?logo=python&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Tests](https://img.shields.io/badge/tests-pytest-0A9EDC?logo=pytest&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

[Live App](https://docsy-ivory.vercel.app) · [API Health](https://docsy-api-production.up.railway.app/api/health) · [Screenshots](#-screenshots) · [Workflow](#-how-it-works) · [Results](#-evaluation-results) · [Lessons Learned](docs/lessons_learned.md)

</div>

---

## 🎯 The Problem

Most people sign insurance policies, rental leases, loan contracts, and job offer letters **without reading the fine print**.  
Waiting periods, room-rent sub-limits, foreclosure fees, and non-compete clauses only surface when money is already on the line.

Generic *"chat with your PDF"* tools make it worse — they **guess confidently** and give you no proof to verify.

> **DocSy reads every clause, flags hidden traps, cites the exact highlighted PDF page, and refuses to guess when the document lacks evidence.**

---

## 📸 Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/login.jpg" alt="DocSy Sign-In Screen" width="100%"/>
      <br/><sub><b>1. Login-First Gate</b> — Interactive 3-tab contract preview (`Rental Lease · Loan Terms · Offer & NDA`)</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/home.jpg" alt="DocSy Open-Canvas Home" width="100%"/>
      <br/><sub><b>2. Open-Canvas Home</b> — Comet-beam dropbar & live 3D-tilt showcase tiles (`Insurance · Lease · Loan · Offer`)</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/compare.jpg" alt="DocSy Compare Two PDFs Workspace" width="100%"/>
      <br/><sub><b>3. Compare Two PDFs</b> — Side-by-side VS duel dropzone with active KPI cards & 3D silk wave backdrop</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/compare-starter.jpg" alt="DocSy Interactive Empty Starter" width="100%"/>
      <br/><sub><b>4. Smart Empty Starters</b> — Every tab explains itself with drag-drop, previews & one-click samples</sub>
    </td>
  </tr>
</table>

> *DocSy runs in a locked high-contrast Dark Mode with a GPU-light 60fps interactive 3D silk wave backdrop (`CourtroomBackdrop`).*

---

## ✨ Features

| Tab | What you get |
|---|---|
| **Home** | Open-canvas centered hero, orbiting emerald→cyan comet dropbar, live scenario morphing (**Insurance · Lease · Loan · Offer**), 3D-tilt glass showcase tiles with animated gauge count-up, typing Q&A preview, fanning dual-PDF cards, and recent saved docs |
| **Risks** | Weighted **0–100 safety score** gauge, interactive clickable Donut chart, Bar/Radar severity view, **10 fine-print risk traps**, instant zero-AI **Topic Hits Radar**, auto-extracted numbers/dates/caps, one-click `Copy brief`, and direct card bookmarks |
| **Ask** | Grounded Q&A in **English, Hindi, or Hinglish** (inline switcher), **voice input mic** (Web Speech API), clickable inline `[clause]` proof links, **Proof Check** panel (Vector + BM25 + RRF trace), **abstention** when evidence is missing, excerpt previews, follow-up pills, and `.md` chat export |
| **Compare** | Side-by-side **VS duel** across 16 contract/policy topics with **Overlap match % bar**, `Only diffs` filter, topic search, extracted numbers, `.md` diff export, plus built-in **Sample Plan A** (`health_insurance_policy.pdf`) & **Sample Plan B** (`health_insurance_plan_b.pdf`) and 1-click **`Compare Sample A vs B`** |
| **Terms** | Hierarchical clause explorer with emerald/cyan **Sections per page** chart (click any bar to filter), quick-find keyword chips (`waiting`, `room rent`, `refund`, `cancel`, `excluded`, `penalty`, `notice`, `fee`), card/table layouts, copy/bookmark buttons, and **Smart Search (instant)** (Vector vs BM25 vs Hybrid RRF with zero AI calls) |
| **PDF** | Crisp PyMuPDF page renderer with **keyword highlight presets**, **quick-jump flagged page pills**, **`←` / `→` keyboard navigation**, silent `page ± 1` prefetching, smooth loading overlay, right-rail clause/risk inspector, and full-page open link |
| **Saved** | Personal signing & negotiation checklist synced to `localStorage` — bookmark clauses from any tab, add **custom reminders**, tick checkboxes with a **live progress bar**, filter `All · Pending · Done`, load 1-click starter templates (*Insurance · Lease · Loan*), copy, or export `.md` |
| **Auth & History** | Mandatory login-first gate (`/login` & `/register`), scrypt password hashing, HS256 JWT sessions, SQLite saved document/chat/risk history, and account preferences synced to backend |

---

## 🔀 How It Works

### User Workflow

```mermaid
flowchart TD
    U([User Opens DocSy]) --> AUTH{Signed In?}
    AUTH -->|No| LOGIN["Sign In / Register (/login)"]
    LOGIN --> HOME["Home — Drop PDF or Load Sample"]
    AUTH -->|Yes| HOME

    HOME --> IDX["FastAPI Indexes PDF<br/>Hierarchy-Aware Clause Splitter + BM25 + bge-small"]
    IDX --> RISKS["Risks Tab<br/>0-100 Score, Charts & Topic Hits"]
    IDX --> ASK["Ask Tab<br/>EN / HI / Hinglish + Voice Mic + Citations"]
    IDX --> COMP["Compare Tab<br/>PDF A vs PDF B or Sample Plan B"]
    IDX --> TERMS["Terms Tab<br/>Browse Clauses & Smart Search RRF"]
    IDX --> PDF["PDF Tab<br/>Highlighted Pages & Flag Jumps"]

    RISKS --> SAVE["Saved Checklist<br/>Bookmarks, Notes, Progress & Export"]
    ASK --> SAVE
    TERMS --> SAVE
    PDF --> SAVE
```

### System Architecture

```mermaid
flowchart LR
    subgraph FE["Frontend — Vercel (Next.js 16 + Tailwind v4)"]
        UI["Dynamic Lazy Views<br/>Home · Risks · Ask · Compare · Terms · PDF · Saved"]
        PRE["Hover Prefetch + Page ±1 Prefetch<br/>API Preconnect + Request Timeouts"]
    end

    subgraph BE["Backend — Railway (FastAPI + Docker)"]
        GZIP["GZip Middleware + CORS"]
        CACHE["RAM LRU Caches<br/>48 PNG Pages · Facts · Sample B"]
        DB["SQLite Store<br/>Users · History · Chats · Risk Cache"]
        ING["PyMuPDF Loader<br/>Header/Footer Strip + Hierarchical Clauses"]
        RET["Hybrid Retriever<br/>BM25 + bge-small-en-v1.5 (RRF)"]
    end

    subgraph AI["Generation — Google AI"]
        GEM["Gemini 2.5 Flash<br/>Retry Backoff + Citation Guard"]
    end

    UI --> PRE
    PRE -->|HTTPS + Bearer JWT| GZIP
    GZIP --> CACHE
    GZIP --> DB
    GZIP --> ING
    ING --> RET
    RET --> GEM
    GEM -->|Verified citations or NOT_FOUND| GZIP
```

### Grounded Q&A & Abstention Flow

```mermaid
sequenceDiagram
    participant User
    participant Web as Next.js App
    participant API as FastAPI Backend
    participant Hybrid as BM25 + Vector RRF
    participant LLM as Gemini 2.5 Flash

    User->>Web: Asks question in EN / HI / Hinglish
    Web->>API: POST /api/documents/{id}/ask
    API->>Hybrid: Search top-k clauses (cosine + BM25)
    Hybrid-->>API: Ranked clauses + RRF trace
    API->>LLM: Grounded prompt (context clauses only)
    LLM-->>API: Reply with [clause_id] or NOT_FOUND
    API->>API: Validate citations (drop invented IDs)
    API-->>Web: Answer + trust badge + verified sources + trace
    Web-->>User: Clickable inline proof -> opens highlighted PDF page
```

---

## ⚡ Performance & UX Engineering

DocSy is tuned for snappy everyday responsiveness on both desktop and mobile:

- **Frontend Code Splitting:** All 8 heavy workspace views (`RiskView`, `AskView`, `ClausesView`, `CompareView`, `PdfViewerView`, `SavedNotesView`, `ClauseDrawer`, `AccountModal`) load lazily via `next/dynamic()` with frosted skeleton placeholders — keeping initial `/` and `/login` payloads lean (Recharts loads only when you open `Risks` or `Terms`).
- **Perceived Zero-Latency Navigation:** Tab hover/focus prefetches the next tab's JS chunk; `PdfViewerView` silently prefetches `page ± 1` PNGs for instant arrow-key flipping; `layout.tsx` preconnects to the Railway API origin.
- **Non-Blocking Progressive Hydration:** Clauses render as soon as they arrive while risk cache, key facts, and saved chats hydrate in parallel without blocking the UI. Global emerald→cyan top shimmer progress line gives calm feedback during uploads, scans, and Q&A.
- **Backend GZip & RAM Caching:** `GZipMiddleware` shrinks JSON payloads ~70–80% (`533 B` gzipped on `/api/risk-patterns`), an in-memory **48-page LRU PNG cache** makes repeated page renders instant, and parsed **Sample Plan B** + extracted key facts are cached per session.
- **Adaptive 60fps Canvas Backdrop:** The interactive 3D silk wave mesh drops unnecessary `ctx.save/restore` calls, cruises smoothly at ~30fps when idle, ramps to 60fps on pointer motion, pauses when tabs are hidden, and respects `prefers-reduced-motion`.
- **Resilience:** Smart `AbortController` request timeouts with friendly non-technical errors, debounced `localStorage` writes on note typing, and a React `ErrorBoundary` fallback card.

---

## 📊 Evaluation Results

> ⚠️ **Honest caveat:** Evaluated on 1 real health insurance policy (`19 pages`, `83 clauses`) with self-authored questions and gold labels. These figures highlight *relative* gains across retrieval strategies, not guaranteed real-world accuracy across unseen contracts.

**Retrieval Ablation** (`n = 38` answerable questions)

| Method | hit@5 | recall@5 | MRR |
|---|---:|---:|---:|
| Vector only (`bge-small-en-v1.5`) | 0.92 | 0.92 | 0.86 |
| BM25 only | 0.97 | 0.97 | 0.90 |
| **Hybrid (BM25 + Vector RRF)** | **1.00** | **0.99** | **0.93** |

**Answer Grounding & Abstention** (`n = 46`: 38 answerable, 8 unanswerable — raw log in [abstain_out.txt](abstain_out.txt))

| Metric | Result |
|---|---|
| Correct refusal on unanswerable questions | **8 / 8** |
| False refusal on answerable questions | **0 / 38** |
| Answers containing a verified citation | **37 / 38** |

**Sample Comparison Output** (`health_insurance_policy.pdf` vs `health_insurance_plan_b.pdf`)

| Shared Topics | Only Plan A | Only Plan B | Overlap Match |
|---:|---:|---:|---:|
| **10** | **5** (`deductible`, `sublimit`, `maternity`, `cataract`, `interest`) | **1** (`deposit_penalty`) | **63%** |

---

## 🔌 Core API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Status, `model_loaded`, `gemini_configured`, `sample_available` |
| `POST` | `/api/auth/register` · `/login` · `/guest` | Account auth (scrypt + HS256 JWT) |
| `POST` | `/api/documents` | Upload & index a PDF (optional `skip_pages`) |
| `POST` | `/api/documents/sample` | Load built-in sample (`{"variant": "a" \| "b", "skip_pages": ""}`) |
| `GET` | `/api/documents/{id}/clauses` | Indexed hierarchical clauses + page density |
| `GET` | `/api/documents/{id}/facts` | Zero-AI durations, percentages, amounts & topic hits (cached) |
| `POST` | `/api/documents/{id}/risk` | Weighted 10-trap Gemini risk scan (cached per doc) |
| `POST` | `/api/documents/{id}/ask` | Citation-validated Hybrid RRF Q&A (`English` / `Hindi` / `Hinglish`) |
| `POST` | `/api/documents/{id}/search` | Zero-AI Vector vs BM25 vs Hybrid RRF ranking |
| `POST` | `/api/documents/{id}/compare` | Compare active PDF with an uploaded 2nd PDF |
| `POST` | `/api/documents/{id}/compare/sample` | Compare active PDF against built-in Sample Plan B (cached) |
| `GET` | `/api/documents/{id}/pages/{n}.png` | Highlighted PDF page render (LRU RAM cache) |

---

## 🚀 Live Deployment & Local Setup

### Production Stack
- **Frontend (Vercel):** [docsy-ivory.vercel.app](https://docsy-ivory.vercel.app) (`rootDirectory: "web"`)
- **Backend (Railway):** [docsy-api-production.up.railway.app](https://docsy-api-production.up.railway.app/api/health) (Docker + FastAPI + pre-cached `BAAI/bge-small-en-v1.5` + `GEMINI_API_KEY` set in Railway Variables)

### Run Locally

```bash
git clone https://github.com/Sumit95233/docsy.git
cd docsy
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements-api.txt
```

Create a local `.env` (never commit it — see `.env.example`):

```env
GEMINI_API_KEY=your_google_ai_studio_key
GEMINI_MODEL=gemini-2.5-flash
```

**Terminal 1 — FastAPI backend:**

```bash
uvicorn api.main:app --reload --port 8000
```

**Terminal 2 — Next.js frontend:**

```bash
cd web
npm install
npm run dev
```

*(Legacy Streamlit UI is also kept intact via `streamlit run app.py` using `requirements.txt`.)*

### Tests & Evaluation

```bash
pytest                          # unit tests (auth, ingestion, hybrid, risk, compare)
python eval/run_eval.py         # retrieval ablation (no API key needed)
python eval/run_abstain.py      # refusal + citation check (uses Gemini)
npm --prefix web run build      # Next.js TypeScript + Turbopack build
```

---

## 📁 Project Structure

```text
docsy/
├── web/                            # Next.js 16 + TypeScript + Tailwind v4 + Recharts (Vercel)
│   └── src/
│       ├── app/                    # layout.tsx (locked dark theme, preconnect), globals.css, /login, /register
│       ├── components/             # DocsyApp, WelcomeHero, CourtroomBackdrop, AuthScreen,
│       │                           # RiskView, AskView, CompareView, ClausesView, PdfViewerView,
│       │                           # SavedNotesView, TabEmptyStarter, ClauseDrawer, ErrorBoundary
│       └── lib/                    # api.ts (timeouts & cache), export.ts, types.ts
├── api/                            # FastAPI backend (Railway, Dockerfile)
│   ├── main.py                     # Endpoints, GZip, LRU PNG & Sample B caches
│   ├── auth.py                     # scrypt password hashing + HS256 JWT
│   └── db.py                       # SQLite persistence (users, docs, chats, risks)
├── src/docsy/
│   ├── ingestion/                  # PyMuPDF loader, hierarchy-aware clause splitter
│   ├── retrieval/                  # BM25, dense vector store, Hybrid RRF fusion
│   ├── generation/                 # Grounded prompts, Gemini client (retries), answerer
│   ├── risk/                       # YAML risk patterns + weighted analyzer
│   ├── facts.py                    # Key number extraction & 16-topic PDF comparison
│   └── pdf_viewer.py               # Highlighted PDF page PNG renderer
├── data/samples/
│   ├── health_insurance_policy.pdf # Built-in Sample Plan A (19 pages, 83 clauses)
│   └── health_insurance_plan_b.pdf # Built-in Sample Plan B (4 pages, 16 clauses)
├── docs/
│   ├── banner.png                  # Repository hero banner
│   ├── screenshots/                # Clean cropped live app screenshots
│   └── lessons_learned.md          # Engineering postmortem & iteration notes
├── eval/                           # Retrieval & abstention benchmark scripts
├── tests/                          # pytest suite
├── Dockerfile & railway.json       # Railway production container config
└── app.py                          # Legacy Streamlit interface
```

---

## 🔧 What Failed & What I Learned

Full engineering notes: [docs/lessons_learned.md](docs/lessons_learned.md).

- **Flat clause IDs collided on real contracts:** `1.` resets per section — fixed with a hierarchy-aware parser (`8.A.1.2`, `9.B.4`).
- **Headers/footers leaked into chunks:** stripped lines appearing on >50% of pages.
- **Vector-only search missed exact legal terms** (*"knee replacement"* vs *"Joint Replacement"*) — solved with BM25 + dense RRF fusion.
- **Cosine scores alone couldn't separate unanswerable queries** (0.66 vs 0.62) — abstention moved to the LLM's explicit `NOT_FOUND` decision over retrieved evidence.
- **LLM citation formats drifted** (`[9.A.2, Table A]`) — added bracket parsing that keeps only verified retrieved IDs and drops invented ones.
- **Transient 503/429 responses:** wrapped Gemini calls with exponential backoff retries.
- **LLM risk scores drift slightly between runs:** cached verdicts per document for consistency and speed.

---

## ⚠️ Limitations & Disclaimer

- Benchmark currently covers one health policy with self-written questions; expanding test sets to rental leases and loans is next.
- Supports **digital text PDFs** (scanned OCR is on the roadmap).
- DocSy provides **AI-assisted summaries and risk highlights — not legal, financial, or medical advice.**
- Please upload public or redacted documents only.

---

## 🛠️ Tech Stack

**Frontend:** Next.js 16 · React 19 · TypeScript · Tailwind CSS v4 · Recharts · Lucide Icons · Vercel  
**Backend:** FastAPI · Uvicorn · SQLite · PyMuPDF · `rank-bm25` · `sentence-transformers` (`BAAI/bge-small-en-v1.5`) · CPU PyTorch · Google GenAI (`gemini-2.5-flash`) · Docker · Railway  
**Quality:** pytest · Eval Ablation Suite · GitHub Actions CI

---

## 📄 License

Licensed under the [MIT License](LICENSE).
