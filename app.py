import hashlib
import html
import tempfile
from datetime import datetime
from pathlib import Path

import streamlit as st

from docsy.generation.answerer import Answerer
from docsy.generation.confidence import BADGE
from docsy.ingestion.clause_splitter import split_into_clauses
from docsy.ingestion.loader import load_pdf
from docsy.retrieval.embedder import Embedder
from docsy.retrieval.hybrid import HybridRetriever
from docsy.risk.analyzer import analyze

SAMPLE = Path("data/samples/health_insurance_policy.pdf")
SUGGESTED = [
    "Is knee replacement covered?",
    "Can I cancel and get a refund?",
    "What is the room rent limit?",
    "Is maternity covered?",
    "Is cricket injury covered?",
]

st.set_page_config(page_title="Docsy", page_icon="📄", layout="wide")

CSS = """
<style>
:root{--a:#7c5cff;--b:#ff5ca8;--c:#22d3ee;--glass:rgba(255,255,255,.06);--line:rgba(255,255,255,.14);}
.stApp{background:
  radial-gradient(900px 600px at 10% -10%,rgba(124,92,255,.35),transparent 60%),
  radial-gradient(800px 600px at 100% 10%,rgba(255,92,168,.28),transparent 60%),
  radial-gradient(900px 700px at 50% 120%,rgba(34,211,238,.22),transparent 60%),#0b0b14;}
header[data-testid="stHeader"]{background:transparent;}
section[data-testid="stSidebar"]{background:rgba(15,15,30,.72);backdrop-filter:blur(14px);border-right:1px solid var(--line);}
.block-container{padding-top:1.4rem;max-width:1250px;}

/* hero */
.hero{position:relative;display:flex;align-items:center;justify-content:space-between;gap:24px;
  padding:34px 40px;border-radius:26px;overflow:hidden;margin-bottom:22px;
  background:linear-gradient(135deg,rgba(124,92,255,.28),rgba(255,92,168,.18));
  border:1px solid var(--line);backdrop-filter:blur(18px);
  box-shadow:0 30px 80px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.18);}
.hero h1{margin:0;font-size:3rem;font-weight:800;letter-spacing:-1px;
  background:linear-gradient(90deg,#fff,#c9b8ff,#ff9ccc,#fff);background-size:300% 100%;
  -webkit-background-clip:text;background-clip:text;color:transparent;animation:shine 6s linear infinite;}
.hero p{margin:8px 0 0;color:#d9d6ee;font-size:1.1rem;}
.pill{display:inline-block;padding:5px 14px;border-radius:999px;font-size:.82rem;color:#fff;
  background:rgba(255,255,255,.12);border:1px solid var(--line);margin:14px 8px 0 0;}
@keyframes shine{to{background-position:300% 0}}

/* 3D document stack */
.scene{perspective:900px;width:220px;height:170px;flex:none;}
.stack{position:relative;width:100%;height:100%;transform-style:preserve-3d;
  animation:spin 14s ease-in-out infinite;}
.sheet{position:absolute;left:50px;top:10px;width:120px;height:150px;border-radius:12px;
  background:linear-gradient(160deg,#ffffff,#d8d2ff);box-shadow:0 18px 40px rgba(0,0,0,.45);}
.sheet i{position:absolute;left:14px;right:14px;height:7px;border-radius:4px;background:rgba(80,60,170,.35);}
.sheet i:nth-child(1){top:24px}.sheet i:nth-child(2){top:44px;right:34px}
.sheet i:nth-child(3){top:64px}.sheet i:nth-child(4){top:84px;right:44px}
.sheet i:nth-child(5){top:104px;background:rgba(239,68,68,.6)}
.s1{transform:translateZ(-50px) rotateY(-8deg);opacity:.55}
.s2{transform:translateZ(-20px) rotateY(-4deg);opacity:.8}
.s3{transform:translateZ(14px);animation:bob 4s ease-in-out infinite}
@keyframes spin{0%,100%{transform:rotateX(14deg) rotateY(-26deg)}50%{transform:rotateX(8deg) rotateY(24deg)}}
@keyframes bob{50%{transform:translateZ(30px) translateY(-8px)}}

/* glass cards with 3D tilt */
.glass,.card,.score,.trust,.stat{background:var(--glass);border:1px solid var(--line);
  backdrop-filter:blur(14px);border-radius:18px;
  box-shadow:0 14px 40px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.1);
  transition:transform .25s ease,box-shadow .25s ease,border-color .25s ease;}
.card{padding:14px 18px;margin-bottom:12px;transform-style:preserve-3d;}
.card:hover,.stat:hover{transform:perspective(900px) rotateX(3deg) rotateY(-4deg) translateY(-4px) scale(1.01);
  box-shadow:0 26px 60px rgba(0,0,0,.5);border-color:rgba(255,255,255,.3);}
.card.risky{border-left:6px solid #ef4444}.card.caution{border-left:6px solid #f59e0b}
.card.safe{border-left:6px solid #22c55e}.card.not_present{border-left:6px solid #6b7280}
.card b{font-size:1.04rem}.muted{color:#a5a3c4;font-size:.88rem}
.tag{display:inline-block;padding:2px 10px;border-radius:999px;font-size:.72rem;font-weight:700;margin-left:8px;
  background:rgba(255,255,255,.1)}
.stat{padding:16px 20px}.stat .k{color:#a5a3c4;font-size:.8rem;letter-spacing:.08em;text-transform:uppercase}
.stat .v{font-size:1.9rem;font-weight:800;margin-top:2px}

/* animated gauge */
@property --p{syntax:'<number>';inherits:false;initial-value:0}
.score{padding:22px;text-align:center}
.gauge{--p:0;width:170px;height:170px;margin:4px auto 10px;border-radius:50%;display:grid;place-items:center;
  background:conic-gradient(var(--col) calc(var(--p)*1%),rgba(255,255,255,.08) 0);
  animation:fill 1.4s ease-out forwards;box-shadow:0 0 40px var(--glow);}
.gauge::before{content:"";width:132px;height:132px;border-radius:50%;background:#0f0f1e;grid-area:1/1}
.gauge span{grid-area:1/1;font-size:2.8rem;font-weight:800;z-index:1}
@keyframes fill{from{--p:0}to{--p:var(--target)}}

.trust{padding:10px 16px;margin-bottom:10px}
.stButton>button{border-radius:14px;border:1px solid var(--line);transition:all .2s ease;}
.stButton>button:hover{transform:translateY(-2px) scale(1.02);border-color:var(--a);box-shadow:0 10px 28px rgba(124,92,255,.4);}
.stButton>button[kind="primary"]{background:linear-gradient(90deg,var(--a),var(--b));border:none;font-weight:700;}
.stTabs [data-baseweb="tab"]{font-weight:600}
</style>
"""

HERO = """
<div class="hero">
  <div>
    <h1>Docsy</h1>
    <p>Know before you sign. Ask your document anything, with proof.</p>
    <span class="pill">🔍 Cited answers</span><span class="pill">🚫 Says "I don't know"</span>
    <span class="pill">🚩 Risk report</span><span class="pill">⚡ Hybrid search</span>
  </div>
  <div class="scene"><div class="stack">
    <div class="sheet s1"><i></i><i></i><i></i><i></i><i></i></div>
    <div class="sheet s2"><i></i><i></i><i></i><i></i><i></i></div>
    <div class="sheet s3"><i></i><i></i><i></i><i></i><i></i></div>
  </div></div>
</div>
"""

st.markdown(CSS, unsafe_allow_html=True)
st.markdown(HERO, unsafe_allow_html=True)


# ---------------- cached heavy objects ----------------
@st.cache_resource(show_spinner="Loading search model (once)...")
def get_embedder() -> Embedder:
    return Embedder()


@st.cache_resource(show_spinner="Reading and indexing document...")
def build_bot(pdf_bytes: bytes, name: str) -> tuple[Answerer, int]:
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / name
        path.write_bytes(pdf_bytes)
        pages = load_pdf(path)
    chunks = split_into_clauses(pages)
    return Answerer(HybridRetriever(chunks, embedder=get_embedder())), len(chunks)


@st.cache_resource(show_spinner=False)
def cached_risk(doc_key: str, _bot: Answerer):
    return analyze(_bot.retriever, _bot.llm)


# ---------------- sidebar ----------------
with st.sidebar:
    st.header("📂 Document")
    uploaded = st.file_uploader("Upload a PDF (public documents only)", type="pdf")
    if SAMPLE.exists() and st.button("✨ Try sample health policy", use_container_width=True):
        st.session_state["use_sample"] = True
    language = st.selectbox("🌐 Answer language", ["English", "Hindi", "Hinglish"])
    if st.button("🧹 Clear chat", use_container_width=True):
        st.session_state["history"] = []
    st.info("Free Gemini tier: do not upload personal or confidential documents.")
    st.caption("AI-generated, not legal advice.")

if uploaded:
    pdf_bytes, pdf_name = uploaded.getvalue(), uploaded.name
    st.session_state["use_sample"] = False
elif st.session_state.get("use_sample") and SAMPLE.exists():
    pdf_bytes, pdf_name = SAMPLE.read_bytes(), SAMPLE.name
else:
    st.markdown("### 👈 Upload a PDF or try the sample policy")
    c1, c2, c3 = st.columns(3)
    for col, icon, t, d in [
        (c1, "📤", "1. Upload", "Insurance, rent or loan document"),
        (c2, "🚩", "2. Scan risks", "One-click red-flag report"),
        (c3, "💬", "3. Ask", "Answers with the exact clause"),
    ]:
        col.markdown(
            f'<div class="card"><div style="font-size:2rem">{icon}</div><b>{t}</b>'
            f'<div class="muted">{d}</div></div>',
            unsafe_allow_html=True,
        )
    st.stop()

doc_key = hashlib.md5(pdf_bytes).hexdigest()
bot, n_chunks = build_bot(pdf_bytes, pdf_name)
chunks = bot.retriever.chunks

s1, s2, s3 = st.columns(3)
for col, k, v in [
    (s1, "Document", html.escape(pdf_name[:22])),
    (s2, "Clauses indexed", n_chunks),
    (s3, "Pages", max(c.page_end for c in chunks)),
]:
    col.markdown(f'<div class="stat"><div class="k">{k}</div><div class="v">{v}</div></div>',
                 unsafe_allow_html=True)
st.write("")

tab_risk, tab_chat, tab_explore = st.tabs(["🚩 Risk report", "💬 Ask", "🗂️ Clause explorer"])

# ---------------- risk tab ----------------
with tab_risk:
    if st.button("🔎 Analyze risks", type="primary"):
        with st.spinner("Scanning clauses..."):
            try:
                st.session_state["risk"] = (doc_key, cached_risk(doc_key, bot))
            except Exception as e:
                st.error(f"Risk analysis failed: {e}")

    saved = st.session_state.get("risk")
    if saved and saved[0] == doc_key:
        score, items = saved[1]
        level, col, glow = (
            ("Low", "#22c55e", "rgba(34,197,94,.4)") if score < 34
            else ("Medium", "#f59e0b", "rgba(245,158,11,.4)") if score < 67
            else ("High", "#ef4444", "rgba(239,68,68,.45)")
        )
        left, right = st.columns([1, 2.2])
        with left:
            n = {v: sum(i.verdict == v for i in items) for v in ("risky", "caution", "safe")}
            st.markdown(
                f'<div class="score"><div class="muted">RISK SCORE</div>'
                f'<div class="gauge" style="--target:{score};--col:{col};--glow:{glow}"><span>{score}</span></div>'
                f'<div style="color:{col};font-weight:800;font-size:1.15rem">{level} risk</div>'
                f'<div class="muted" style="margin-top:6px">🔴 {n["risky"]} · 🟡 {n["caution"]} · 🟢 {n["safe"]}</div></div>',
                unsafe_allow_html=True,
            )
        with right:
            show = st.radio("Filter", ["all", "risky", "caution", "safe", "not_present"],
                            horizontal=True, label_visibility="collapsed")
            icon = {"risky": "🔴", "caution": "🟡", "safe": "🟢", "not_present": "⚪"}
            order = {"risky": 0, "caution": 1, "safe": 2, "not_present": 3}
            for it in sorted(items, key=lambda i: order.get(i.verdict, 4)):
                if show != "all" and it.verdict != show:
                    continue
                st.markdown(
                    f'<div class="card {it.verdict}">{icon.get(it.verdict, "⚪")} '
                    f"<b>{html.escape(it.title)}</b>"
                    f'<span class="tag">{it.severity}</span>'
                    f'<span class="muted"> · clause [{html.escape(it.clause)}]</span>'
                    f'<div class="muted" style="margin-top:6px">{html.escape(it.summary)}</div></div>',
                    unsafe_allow_html=True,
                )
        md = [f"# Docsy risk report: {pdf_name}", f"_{datetime.now():%Y-%m-%d}_", "",
              f"**Risk score: {score}/100 ({level})**", ""]
        md += [f"- {icon.get(i.verdict, '')} **{i.title}** [{i.clause}]: {i.summary}" for i in items]
        md.append("\n_AI-generated, not legal advice._")
        st.download_button("⬇️ Download report (.md)", "\n".join(md),
                           file_name="docsy_risk_report.md", mime="text/markdown")
    else:
        st.caption("Click **Analyze risks** to scan waiting periods, caps, exclusions and penalties.")

# ---------------- chat tab (fragment = no full-page rerun) ----------------
st.session_state.setdefault("history", [])
st.session_state.setdefault("answers", {})
fragment = getattr(st, "fragment", lambda f: f)


def run_question(q: str, lang: str) -> None:
    key = (doc_key, q, lang)
    try:
        if key not in st.session_state["answers"]:
            st.session_state["answers"][key] = bot.ask(q, k=4, language=lang)
        st.session_state["history"].append({"q": q, "ans": st.session_state["answers"][key]})
    except Exception as e:
        st.session_state["history"].append({"q": q, "error": str(e)})


@fragment
def chat_ui() -> None:
    st.caption("Try a suggestion:")
    cols = st.columns(len(SUGGESTED))
    for col, s in zip(cols, SUGGESTED):
        if col.button(s, key=f"sug_{s}", use_container_width=True):
            with st.spinner("Searching clauses..."):
                run_question(s, language)

    with st.form("ask_form", clear_on_submit=True):
        q = st.text_input("Ask about the document", placeholder="Is knee replacement covered?")
        sent = st.form_submit_button("Ask", type="primary")
    if sent and q.strip():
        with st.spinner("Searching clauses..."):
            run_question(q.strip(), language)

    for turn in reversed(st.session_state["history"]):
        st.chat_message("user").write(turn["q"])
        with st.chat_message("assistant"):
            if "error" in turn:
                st.error(f"LLM error: {turn['error']}")
                continue
            a = turn["ans"]
            st.markdown(
                f'<div class="trust"><b>Trust:</b> {BADGE[a.trust]} '
                f'<span class="muted">(similarity {a.top_score:.2f})</span></div>',
                unsafe_allow_html=True,
            )
            st.write(a.text)
            for c in a.sources:
                label = f"[{c.clause_id or 'p' + str(c.page_start)}] {c.heading or ''} · page {c.page_start}"
                with st.expander(f"📌 {label}"):
                    st.text(c.text)


with tab_chat:
    chat_ui()

# ---------------- explorer tab ----------------
with tab_explore:
    kw = st.text_input("Search clauses (instant, no AI)", placeholder="waiting, refund, ambulance...")
    pool = [c for c in chunks if kw.lower() in (c.text + " " + (c.heading or "")).lower()] if kw else chunks
    st.caption(f"{len(pool)} clauses")
    for c in pool[:40]:
        with st.expander(f"[{c.clause_id or 'preamble'}] {c.heading or ''} · page {c.page_start}"):
            st.text(c.text)