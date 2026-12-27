<div align="center">

<img src="docs/banner.png" alt="DocSy — Understand any PDF before you sign" width="100%"/>

# DocSy

### Understand any PDF before you sign.

**Citation-grounded Hybrid RAG for insurance policies, rental leases, loan agreements, and job offer letters.**  
Spots hidden fine-print traps, answers in **English, Hindi, or Hinglish** with exact page proof, compares two PDFs side-by-side, and honestly says *"I don't know"* when evidence isn't in the document.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-docsy--ivory.vercel.app-10B981?style=for-the-badge&logo=vercel&logoColor=white)](https://docsy-ivory.vercel.app)
[![API Health](https://img.shields.io/badge/API-Railway%20FastAPI-0EA5E9?style=for-the-badge&logo=fastapi&logoColor=white)](https://docsy-api-production.up.railway.app/api/health)
[![Next.js 16](https://img.shields.io/badge/Frontend-Next.js%2016-0F172A?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![Gemini 2.5 Flash](https://img.shields.io/badge/LLM-Gemini%202.5%20Flash-38BDF8?style=for-the-badge&logo=google&logoColor=white)](https://ai.google.dev/)

![Python](https://img.shields.io/badge/python-3.11+-3776AB?logo=python&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06B6D4?logo=tailwindcss&logoColor=white)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?logo=fastapi&logoColor=white)
![Tests](https://img.shields.io/badge/tests-pytest-0A9EDC?logo=pytest&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

</div>

---

## 📑 Table of Contents

- [Why DocSy?](#-why-docsy)
- [Screenshots Walkthrough (Full-Size)](#-screenshots-walkthrough)
- [Complete Feature Breakdown](#-complete-feature-breakdown)
- [End-to-End Workflows & Flowcharts](#-end-to-end-workflows--flowcharts)
  - [1. User Journey Flowchart](#1-user-journey-flowchart)
  - [2. Full-Stack System Architecture](#2-full-stack-system-architecture)
  - [3. PDF Ingestion & Hybrid Indexing Pipeline](#3-pdf-ingestion--hybrid-indexing-pipeline)
  - [4. Grounded Q&A & Abstention Sequence](#4-grounded-qa--abstention-sequence)
  - [5. Weighted Risk Scoring Pipeline](#5-weighted-risk-scoring-pipeline)
- [Performance & Engineering Highlights](#-performance--engineering-highlights)
- [Evaluation Results](#-evaluation-results)
- [Core API Reference](#-core-api-reference)
- [Live Deployment & Local Setup](#-live-deployment--local-setup)
- [Project Structure](#-project-structure)
- [Lessons Learned](#-lessons-learned)
- [Limitations & Disclaimer](#-limitations--disclaimer)
- [Tech Stack & License](#-tech-stack--license)

---

## 🎯 Why DocSy?

Most people sign **insurance policies, rental leases, loan contracts, and offer letters** without reading every page. Waiting periods, room-rent sub-limits, foreclosure penalties, lock-in clauses, and non-compete restrictions usually come to light **only when a claim is rejected or a fee is deducted**.

Generic *"chat with your PDF"* tools make this riskier: they **hallucinate confidently**, mix up sections, and hide where a claim came from.

| What normal PDF chatbots do | What DocSy does instead |
|---|---|
| Split PDFs blindly every N characters | **Hierarchy-aware clause parser** preserves legal IDs like `8.A.1.2` and `9.B.4` |
| Rely on vector similarity alone | **Hybrid RRF fusion** combines BM25 exact keywords + `bge-small-en-v1.5` semantics |
| Invent answers when context is missing | **Explicit abstention (`NOT_FOUND`)** refuses to guess instead of hallucinating |
| Plain unverified wall of text | **Every claim links to `[clause]`** and opens directly on the **highlighted PDF page** |
| English-only robotic explanations | Simple **English, Hindi, or Hinglish** explanations with voice input support |

> **Built for everyday readers, families, tenants, borrowers, and professionals — no legal background required.**

---

## 📸 Live Screenshots Walkthrough

*Every screenshot below was captured straight from the live production app (`docsy-ivory.vercel.app`) running against the real Railway backend and Gemini 2.5 Flash. Click any image to inspect it at full resolution.*

### 1. Login-First Gate (`/login`)
A calm, distraction-free entry screen with a live 3-tab contract preview (**Rental Lease · Loan Terms · Offer & NDA**) so visitors instantly understand DocSy before signing in.

<p align="center">
  <a href="docs/screenshots/login-v2.jpg">
    <img src="docs/screenshots/login-v2.jpg" alt="DocSy Sign-In screen with 3-tab live contract preview" width="100%"/>
  </a>
</p>

- Locked high-contrast Dark Mode with an interactive 3D silk wave backdrop
- Mandatory sign-in gate using `scrypt` password hashing and `HS256` JWT sessions

---

### 2. Open-Canvas Home & Dropzone (`/`)
Clean full-width top navigation (`Home · Risks · Ask · Compare · Terms · PDF · Saved`) with an orbiting comet-beam dropbar and live scenario morphing (**Insurance · Lease · Loan · Offer**).

<p align="center">
  <a href="docs/screenshots/home-v2.jpg">
    <img src="docs/screenshots/home-v2.jpg" alt="DocSy Open-Canvas Home with floating dropbar and interactive bento tiles" width="100%"/>
  </a>
</p>

- One-click **Try sample health policy** plus interactive 3D-tilt showcase tiles
- Live previews of Risk Gauge (`62/100`), Hinglish Q&A (`p.8`), and Dual-PDF Comparison (`3 diffs`)

---

### 3. Risks — AI Safety Score, Charts & Priority Red Flags
Weighted **0–100 risk score** gauge, interactive clickable **Donut** chart, **Bar / Radar** exposure view, and top red-flag cards with one-click **Inspect PDF**, **Ask AI**, and **Bookmark** actions.

<p align="center">
  <a href="docs/screenshots/risks-v2.jpg">
    <img src="docs/screenshots/risks-v2.jpg" alt="DocSy Risk Dashboard showing 61/100 gauge, donut chart, bar chart, and red-flag cards" width="100%"/>
  </a>
</p>

- Live scan on `health_insurance_policy.pdf` flagged **61/100 (Medium Risk)** across **10 findings** (`4 Risky · 5 Caution · 1 Safe`)
- Filter bar supports verdict tabs, severity chips (`High · Medium · Low`), and live keyword search

---

### 4. Ask — Grounded Hinglish Q&A with Verified Citations
Ask any question in **English, Hindi, or Hinglish** (typed or via the voice mic button). Every answer links directly to verified `[clause]` IDs and refuses to guess when evidence isn't in the PDF.

<p align="center">
  <a href="docs/screenshots/ask-v2.jpg">
    <img src="docs/screenshots/ask-v2.jpg" alt="DocSy Ask tab answering a Hinglish question with clickable verified citations" width="100%"/>
  </a>
</p>

- Real query: *"Room rent limit kya hai aur kya knee replacement cover hai?"* → cited **`[8.A.1]` (p.2)** & **`[8.A.1.2]` (p.3)**
- Expandable **Proof check** panel (`4 sections checked · 2 verified links`), confidence bar (`match 62%`), excerpt previews, follow-up pills, and `.md` export

---

### 5. Compare — Real Side-by-Side PDF Diff Matrix
Put any two PDFs head-to-head across **16 key contract & policy topics**. Built-in **Sample Plan A** and **Sample Plan B** let anyone test real diffs in one click.

<p align="center">
  <a href="docs/screenshots/compare-v2.jpg">
    <img src="docs/screenshots/compare-v2.jpg" alt="DocSy Compare tab showing 63% overlap match and side-by-side waiting period diffs" width="100%"/>
  </a>
</p>

- Live diff of `health_insurance_policy.pdf` vs `health_insurance_plan_b.pdf`: **`63%` Overlap Match**, **`10 shared`**, **`6 differences`** (`5 only A · 1 only B`)
- Side-by-side extracted numbers highlight differences immediately (e.g., `48 months / 24 months` vs `12 months / 24 months`) with `Only diffs` filter and `Export diff (.md)`

---

### 6. Terms — Hierarchical Clause Explorer & Page Density
Every PDF is split into clean legal clauses (not arbitrary fixed chunks). Click any bar in the **Sections per page** chart or use quick-find chips (`Waiting`, `Room Rent`, `Refund`, `Cancel`, `Excluded`, `Penalty`, `Notice`, `Fee`).

<p align="center">
  <a href="docs/screenshots/terms-v2.jpg">
    <img src="docs/screenshots/terms-v2.jpg" alt="DocSy Terms Explorer with emerald page density chart and quick-find chips" width="100%"/>
  </a>
</p>

- Includes **Card / Table** layouts, one-click text copy, direct bookmarking, and **Smart Search (instant)** (zero-AI Vector vs BM25 vs Hybrid RRF ranking)

---

### 7. PDF — Highlighted Page Viewer & Flagged-Page Jumps
Inspect the exact source page with searched or flagged words highlighted directly in yellow, flip pages using **`←` / `→` arrow keys**, and jump straight to flagged pages (`p.2`, `p.3`, `p.5`, `p.6`, `p.9`, `p.10`).

<p align="center">
  <a href="docs/screenshots/pdf-viewer-v2.jpg">
    <img src="docs/screenshots/pdf-viewer-v2.jpg" alt="DocSy PDF Viewer rendering page 5 with yellow highlights and right-rail clause inspector" width="100%"/>
  </a>
</p>

- Real page `5 of 19` highlighting every occurrence of `waiting` alongside right-rail cards (`[9.A.1]`, `[9.A.2]`, `[9.A.3]`) with `Inspect`, `Ask AI`, and Bookmark buttons
- Background `page ± 1` prefetching + backend 48-page LRU PNG cache for instant flipping

---

### 8. Saved — Personal Signing & Negotiation Checklist
Bookmark any risky or important clause from `Risks`, `Terms`, `PDF`, or the clause drawer — or add your own custom reminders before signing.

<p align="center">
  <a href="docs/screenshots/saved-v2.jpg">
    <img src="docs/screenshots/saved-v2.jpg" alt="DocSy Saved checklist showing bookmarked exclusion clause, progress bar, and notes" width="100%"/>
  </a>
</p>

- Live **Checklist progress bar** (`0/1 checked`), `All · Pending · Done` filters, editable review notes, starter templates (*Insurance · Lease · Loan*), `Copy`, and `Export (.md)`

---

## ✨ Complete Feature Breakdown

| Section | Key Capabilities |
|---|---|
| **Home** | Floating comet-beam PDF dropbar, one-click sample policy loader, live scenario morphing (`Insurance · Lease · Loan · Offer`), 3D-tilt showcase tiles with animated gauge count-up, live typing chat preview, fanning dual-PDF visuals, and recent saved PDFs strip |
| **Risks** | Weighted **0–100 safety score** gauge, interactive clickable Donut chart, Bar/Radar severity exposure toggle, **10 fine-print risk traps**, instant zero-AI **Topic Hits Radar**, auto-extracted **Dates / Caps / Amounts** chips, `Copy brief` summary, and direct card **Bookmark** buttons |
| **Ask** | Plain-language Q&A with inline **English · Hindi · Hinglish** switcher, **Voice Input Mic** (Web Speech API, `en-IN` / `hi-IN`), auto-growing composer, clickable `[clause]` proof links, collapsible **Proof Check** trace (Vector rank, Cosine, BM25 rank, RRF score), honest abstention (`NOT_FOUND`), excerpt preview, follow-up pills, and `.md` chat export |
| **Compare** | Side-by-side diff across **16 contract & policy topics** with **Overlap match % bar**, `All · Only diffs · In both · Only A · Only B` filters, topic search, extracted numbers, `.md` report export, built-in **Sample Plan A** (19 pages, 83 clauses) & **Sample Plan B** (4 pages, 16 clauses), plus instant **Compare Sample A vs B** |
| **Terms** | Organized hierarchical clause explorer with interactive **Sections per page** bar chart (click any bar to filter), quick-find keyword chips (`waiting`, `room rent`, `refund`, `cancel`, `excluded`, `penalty`, `notice`, `fee`), Card/Table toggle, copy & bookmark buttons, and **Smart Search (instant)** comparing Meaning vs Exact Word vs Hybrid RRF (zero AI cost) |
| **PDF** | Crisp PyMuPDF page renderer with **keyword highlight presets**, **quick-jump flagged page pills**, **`←` / `→` keyboard navigation**, silent **`page ± 1` prefetching**, smooth loading overlay, right-rail section & risk inspector, direct bookmarks, and full-page open link |
| **Saved** | Personal signing & negotiation checklist stored locally — bookmark clauses from Risks, Terms, PDF, or the clause drawer, add **custom reminders**, tick checkboxes with a **live progress bar**, filter `All · Pending · Done`, load 1-click starter templates (*Health Insurance · Rental Lease · Loan Agreement*), copy, or export `.md` |
| **Account & Shell** | Login-first auth gate (`/login` & `/register`), `scrypt` + `HS256` JWT sessions, SQLite history sync (documents, chats, cached risk scans), locked Dark Mode, `ErrorBoundary` fallback, and global emerald-cyan top loading shimmer bar |

---

## 🔀 End-to-End Workflows & Flowcharts

### 1. User Journey Flowchart

How an everyday user moves through DocSy from opening the app to signing with confidence:

```mermaid
flowchart TD
    Start(["User opens DocSy"]) --> Gate{"Signed in?"}
    Gate -- "No" --> Login["Sign In or Register on /login"]
    Login --> Home["Home Workspace"]
    Gate -- "Yes" --> Home

    Home --> Input{"Choose Input"}
    Input -- "Drag & drop PDF" --> Upload["POST /api/documents"]
    Input -- "Try Sample A or B" --> Sample["POST /api/documents/sample"]
    Input -- "Click Saved tab" --> SavedOnly["Checklist & Templates (no PDF needed)"]

    Upload --> Ready["Indexed Document Ready"]
    Sample --> Ready

    Ready --> Risks["Risks Tab: 0-100 Score, Charts & Instant Hits"]
    Ready --> Ask["Ask Tab: EN / HI / Hinglish + Voice + Proof"]
    Ready --> Compare["Compare Tab: Doc A vs Doc B or Sample B"]
    Ready --> Terms["Terms Tab: Clauses & Instant Smart Search"]
    Ready --> Pdf["PDF Tab: Highlighted Pages & Flag Jumps"]

    Risks --> Drawer["Clause Drawer (Verified Text + PDF Preview)"]
    Ask --> Drawer
    Terms --> Drawer
    Pdf --> Drawer

    Drawer --> Saved["Saved Checklist: Notes, Done %, Export .md"]
    Risks --> Saved
    Terms --> Saved
    Pdf --> Saved
    Compare --> ExportDiff["Export Side-by-Side Diff (.md)"]
```

---

### 2. Full-Stack System Architecture

Decoupled production architecture with **Vercel** serving the statically optimized Next.js frontend and **Railway** hosting the containerized FastAPI + PyTorch Hybrid RAG backend:

```mermaid
flowchart LR
    subgraph Client["Frontend — Vercel (Next.js 16 + React 19)"]
        UI["Lazy-Loaded Views via next/dynamic"]
        Prefetch["Hover Tab Prefetch + Page +/-1 Prefetch"]
        State["Local Checklist + Timeout-Guarded API Client"]
    end

    subgraph Server["Backend — Railway (FastAPI + Docker)"]
        MW["CORS + GZip Middleware"]
        Auth["scrypt + HS256 JWT Auth"]
        DB["SQLite Store (Users, Docs, Chats, Risks)"]
        Cache["RAM LRU Cache (48 PNGs, Facts, Sample B)"]
        RAG["PyMuPDF + Clause Splitter + Hybrid RRF"]
    end

    subgraph External["Google AI"]
        Gemini["Gemini 2.5 Flash (Retry Backoff)"]
    end

    UI --> Prefetch
    Prefetch --> State
    State -- "HTTPS + Bearer JWT + Preconnect" --> MW
    MW --> Auth
    MW --> Cache
    MW --> DB
    MW --> RAG
    RAG --> Gemini
    Gemini -- "Grounded JSON / Text + Citations" --> MW
```

---

### 3. PDF Ingestion & Hybrid Indexing Pipeline

Why DocSy finds the right clause when fixed-size chunkers fail:

```mermaid
flowchart LR
    Raw["Uploaded / Sample PDF"] --> Meta["Validate Size & Read Page Count"]
    Meta --> Skip["Apply Optional skip_pages Filter"]
    Skip --> Clean["PyMuPDF Extract + Strip Repeated Headers/Footers"]
    Clean --> Parse["Hierarchy-Aware Clause Splitter (e.g. 9.A.2)"]
    Parse --> Type["Detect Doc Type (Insurance / Lease / Loan / General)"]

    Type --> Facts["Deterministic Facts Extractor (Dates, %, Amounts)"]
    Type --> BM25["BM25 Lexical Index (Exact Legal Terms)"]
    Type --> Vec["Dense Embeddings (BAAI/bge-small-en-v1.5)"]

    BM25 --> RRF["Reciprocal Rank Fusion (Hybrid Retriever)"]
    Vec --> RRF
    RRF --> Session["Cached DocSession (LRU RAM, max 12 docs)"]
```

---

### 4. Grounded Q&A & Abstention Sequence

Every question goes through dual retrieval, strict grounding, and post-generation citation validation before anything is displayed:

```mermaid
sequenceDiagram
    actor User
    participant Web as "Next.js App"
    participant API as "FastAPI API"
    participant Ret as "Hybrid RRF (BM25 + bge-small)"
    participant LLM as "Gemini 2.5 Flash"

    User->>Web: Asks question (typed or voice mic, EN/HI/Hinglish)
    Web->>API: POST /api/documents/{id}/ask
    API->>Ret: Fetch top-k clauses + rank trace
    Ret-->>API: Ranked clauses, cosine, BM25 & RRF scores

    alt Retrieval floor too low
        API-->>Web: Abstain immediately ("No supporting evidence")
    else Sufficient candidate clauses
        API->>LLM: System grounding prompt + numbered context clauses only
        LLM-->>API: Answer with [clause_id] tags OR "NOT_FOUND"
        API->>API: Parse brackets — keep valid IDs, drop invented IDs
        API-->>Web: Verified answer + trust badge + sources + RRF trace
    end

    Web-->>User: Renders clickable [clause] badges
    User->>Web: Clicks [clause] badge
    Web-->>User: Opens highlighted PDF page inside Clause Drawer
```

---

### 5. Weighted Risk Scoring Pipeline

How DocSy turns 10 fine-print traps into a transparent, auditable **0–100 score** in a single LLM pass:

```mermaid
flowchart LR
    P["10 YAML Risk Patterns"] --> R["Top-2 Clauses per Topic (Hybrid RRF)"]
    R --> G["Single Batched Gemini Call (Strict JSON)"]
    G --> V["Assign Verdict per Topic"]
    V --> W["Apply Weights: High=3, Medium=2, Low=1"]
    W --> S["Normalized Score = round(100 * Earned / Total)"]
    S --> C["Cache per Doc + Persist in SQLite"]
    C --> D["Render Gauge, Donut, Bar/Radar & Risk Cards"]
```

**Scoring weights:**
- **Severity multiplier:** `High = 3` · `Medium = 2` · `Low = 1`
- **Verdict multiplier:** `Risky = 1.0` · `Caution = 0.5` · `Safe = 0.0` · `Not present = 0.0`
- **Score tiers:** `0–33` Low risk (emerald) · `34–66` Medium risk (amber) · `67–100` High risk (rose)

---

## ⚡ Performance & Engineering Highlights

Every layer was profiled and tuned for fast perceived and real speed:

| Layer | Optimization | Impact |
|---|---|---|
| **Initial Load** | `next/dynamic()` lazy code-splitting for all 8 heavy views + modals | Recharts & heavy tabs excluded from `/` and `/login` initial bundle |
| **Tab Switching** | `onMouseEnter` / `onFocus` dynamic chunk prefetch | Next tab JS warms before click for instant switching |
| **PDF Viewing** | Background `page ± 1` image prefetch + backend **48-page LRU PNG cache** | Arrow-key flipping & highlight toggles feel instantaneous |
| **Network Latency** | `<link rel="preconnect">` to Railway + `GZipMiddleware` (min 500 B) | Early TLS handshake; ~70–80% smaller JSON (`533 B` gzipped on `/api/risk-patterns`) |
| **Doc Hydration** | Progressive non-blocking fetches (`clauses`, `facts`, `risk`, `chats`) | Clauses render immediately while secondary panels populate behind them |
| **Repeat Actions** | Cached parsed Sample Plan B & per-document `extract_key_facts` | Instant repeat compares and `<1 ms` facts reads |
| **60fps Visuals** | Zero `ctx.save/restore` canvas loop, adaptive 30/60fps pacing, lighter blur | Smooth scrolling on laptops & phones; pauses when tab is hidden |
| **Reliability** | `AbortController` timeouts, debounced `localStorage`, React `ErrorBoundary` | Friendly recovery messages instead of frozen spinners or blank screens |

**Live Verified Snapshot:**
- `https://docsy-ivory.vercel.app/` → HTTP `200` (`~0.18s`)
- `https://docsy-api-production.up.railway.app/api/health` → `status: "ok"`, `model_loaded: true`, `gemini_configured: true`
- `https://docsy-api-production.up.railway.app/api/risk-patterns` → HTTP `200`, `Content-Encoding: gzip`, `533 bytes`

---

## 📊 Evaluation Results

> **Honest caveat:** Measured on 1 real 19-page health insurance policy (83 clauses) with self-written questions and gold labels. Numbers reflect *relative* differences across retrieval methods, not guaranteed accuracy on every unseen document.

### Retrieval Ablation (`n = 38` answerable questions)

| Method | hit@5 | recall@5 | MRR |
|---|---:|---:|---:|
| Vector only (`bge-small-en-v1.5`) | 0.92 | 0.92 | 0.86 |
| BM25 only | 0.97 | 0.97 | 0.90 |
| **Hybrid (BM25 + Vector RRF)** | **1.00** | **0.99** | **0.93** |

*Concrete example:* For **"Is knee replacement covered?"**, dense-only embeddings initially ranked unrelated clauses higher because the policy says *"Joint Replacement"*. Adding BM25 fused the exact waiting-period clause straight to the top.

### Grounding & Abstention (`n = 46`: 38 answerable, 8 unanswerable)

Full raw output saved in [abstain_out.txt](abstain_out.txt):

| Metric | Score |
|---|---|
| Correct refusal on unanswerable questions | **8 / 8** (100%) |
| False refusal on answerable questions | **0 / 38** (0%) |
| Answers containing a verified citation | **37 / 38** (97%) |

### Built-In Sample Comparison (`health_insurance_policy.pdf` vs `health_insurance_plan_b.pdf`)

| Shared Topics | Only Plan A | Only Plan B | Overlap Match |
|---:|---:|---:|---:|
| **10** | **5** (`deductible`, `sublimit`, `maternity`, `cataract`, `interest`) | **1** (`deposit_penalty`) | **63%** |

---

## 🔌 Core API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Service status, `model_loaded`, `gemini_configured`, `sample_available` |
| `GET` | `/api/risk-patterns` | 10 fine-print risk check definitions (gzipped) |
| `POST` | `/api/auth/register` · `/login` · `/guest` | Account auth (`scrypt` + `HS256` JWT) |
| `GET` / `PATCH` | `/api/auth/me` | Fetch or update profile & preferred language |
| `POST` | `/api/documents` | Upload & index any digital PDF (supports `skip_pages`) |
| `POST` | `/api/documents/sample` | Load built-in sample (`{"variant": "a" \| "b", "skip_pages": ""}`) |
| `GET` | `/api/documents/{id}/clauses` | Indexed hierarchical clauses & per-page density |
| `GET` | `/api/documents/{id}/facts` | Zero-AI durations, percentages, amounts & topic hits (cached) |
| `POST` | `/api/documents/{id}/risk` | Run or re-run weighted 10-trap Gemini risk scan |
| `POST` | `/api/documents/{id}/ask` | Grounded Hybrid RRF Q&A (`English` / `Hindi` / `Hinglish`) |
| `POST` | `/api/documents/{id}/search` | Zero-AI Vector vs BM25 vs Hybrid RRF ranking comparison |
| `POST` | `/api/documents/{id}/compare` | Compare active PDF with an uploaded 2nd PDF |
| `POST` | `/api/documents/{id}/compare/sample` | Compare active PDF with built-in Sample Plan B (cached) |
| `GET` | `/api/documents/{id}/pages/{n}.png` | Highlighted PDF page render (LRU RAM cache, `Cache-Control: 24h`) |

---

## 🚀 Live Deployment & Local Setup

### Production Stack
- **Frontend (Vercel):** [docsy-ivory.vercel.app](https://docsy-ivory.vercel.app) — configured with `rootDirectory: "web"`
- **Backend (Railway):** [docsy-api-production.up.railway.app](https://docsy-api-production.up.railway.app/api/health) — Docker container with pre-cached `BAAI/bge-small-en-v1.5` and `GEMINI_API_KEY` set in Railway environment variables

### Run Locally

```bash
# 1. Clone and create Python environment
git clone https://github.com/Sumit95233/docsy.git
cd docsy
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements-api.txt
```

Create a `.env` file in the repo root (never commit it — see `.env.example`):

```env
GEMINI_API_KEY=your_google_ai_studio_key
GEMINI_MODEL=gemini-2.5-flash
```

```bash
# 2. Start FastAPI backend (Terminal 1)
uvicorn api.main:app --reload --port 8000

# 3. Start Next.js frontend (Terminal 2)
cd web
npm install
npm run dev
```

Open `http://localhost:3000`. *(The legacy Streamlit prototype is also kept intact via `streamlit run app.py` with `requirements.txt`.)*

### Tests & Verification

```bash
pytest                          # Unit tests (auth, splitter, hybrid, risk, compare)
python eval/run_eval.py         # Retrieval ablation (no API key required)
python eval/run_abstain.py      # Refusal + citation validation (uses Gemini)
npm --prefix web run build      # Next.js TypeScript + Turbopack production build
```

---

## 📁 Project Structure

```text
docsy/
├── web/                               # Next.js 16 + TypeScript + Tailwind v4 + Recharts (Vercel)
│   ├── next.config.ts                 # reactStrictMode, compress, poweredByHeader: false
│   └── src/
│       ├── app/                       # layout.tsx (locked dark mode, API preconnect), globals.css, /login, /register
│       ├── components/                # DocsyApp, WelcomeHero, CourtroomBackdrop, AuthScreen,
│       │                              # RiskView, AskView, CompareView, ClausesView, PdfViewerView,
│       │                              # SavedNotesView, TabEmptyStarter, ClauseDrawer, ErrorBoundary
│       └── lib/                       # api.ts (timeouts + cache), export.ts, types.ts
├── api/                               # FastAPI backend (Railway, Dockerfile)
│   ├── main.py                        # Routes, GZip, LRU 48-page PNG & Sample B caches
│   ├── auth.py                        # scrypt password hashing + HS256 JWT
│   └── db.py                          # SQLite persistence (users, docs, chats, risks)
├── src/docsy/
│   ├── ingestion/                     # PyMuPDF loader + hierarchy-aware clause splitter
│   ├── retrieval/                     # BM25, dense embeddings, Hybrid RRF fusion
│   ├── generation/                    # Grounded prompts, Gemini client (backoff retries), answerer
│   ├── risk/                          # 10 YAML risk patterns + weighted analyzer
│   ├── facts.py                       # Key number extractor & 16-topic side-by-side diff
│   └── pdf_viewer.py                  # PyMuPDF highlighted PNG page renderer
├── data/samples/
│   ├── health_insurance_policy.pdf    # Sample Plan A (19 pages, 83 clauses)
│   └── health_insurance_plan_b.pdf    # Sample Plan B (4 pages, 16 clauses)
├── docs/
│   ├── banner.png                     # Custom studio README banner
│   ├── screenshots/                   # Full-resolution cropped live app screenshots
│   └── lessons_learned.md             # Deep engineering postmortem
├── eval/                              # Retrieval & abstention benchmark suite
├── tests/                             # pytest suite
├── Dockerfile & railway.json          # Railway production container configuration
└── app.py                             # Legacy Streamlit interface
```

---

## 🔧 Lessons Learned

Full engineering write-up: [docs/lessons_learned.md](docs/lessons_learned.md).

- **Flat clause IDs collided on real contracts:** `1.` restarts inside every section — solved with a hierarchy-aware parser (`8.A.1.2`, `9.B.4`).
- **Repeated headers & footers polluted chunks:** automatically stripped lines appearing on >50% of pages.
- **Dense search alone missed legal synonyms** (*"knee replacement"* vs *"Joint Replacement"*) — fixed via BM25 + vector RRF fusion.
- **Cosine scores alone failed abstention** (`0.66` relevant vs `0.62` irrelevant) — moved refusal logic to the LLM's explicit `NOT_FOUND` signal over retrieved clauses.
- **Citation formatting drifted** (`[9.A.2, Table A]`) — added bracket extraction that validates every ID against retrieved context and drops invented ones.
- **Provider 503/429 spikes:** added exponential backoff retries in `LLMClient`.
- **LLM risk score variance between runs:** cached per-document risk verdicts in memory and SQLite.

---

## ⚠️ Limitations & Disclaimer

- Current benchmark covers one real health policy with self-authored questions; expanding evaluation sets to rental leases and loan agreements is next.
- Supports **digital text PDFs** only (scanned OCR is on the roadmap).
- DocSy provides **AI-assisted summaries and risk highlights — not legal, financial, or medical advice.**
- Please upload **public or redacted documents only**.

---

## 🛠️ Tech Stack & License

**Frontend:** Next.js 16 · React 19 · TypeScript · Tailwind CSS v4 · Recharts · Lucide Icons · Vercel  
**Backend:** FastAPI · Uvicorn · SQLite · PyMuPDF · `rank-bm25` · `sentence-transformers` (`BAAI/bge-small-en-v1.5`) · CPU PyTorch · Google GenAI (`gemini-2.5-flash`) · Docker · Railway  
**Quality:** pytest · Retrieval & Abstention Eval Suite · GitHub Actions CI

Licensed under the [MIT License](LICENSE).
