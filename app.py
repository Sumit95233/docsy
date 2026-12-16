import tempfile
from datetime import datetime
from pathlib import Path

import streamlit as st

from docsy.generation.answerer import Answerer
from docsy.generation.confidence import BADGE
from docsy.ingestion.clause_splitter import split_into_clauses
from docsy.ingestion.loader import load_pdf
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

st.markdown(
    """
<style>
.hero {padding: 28px 32px; border-radius: 18px; margin-bottom: 18px;
  background: linear-gradient(135deg, #1f2a5a 0%, #4b2a7b 55%, #a23b72 100%);}
.hero h1 {margin: 0; font-size: 2.3rem; color: #fff;}
.hero p {margin: 6px 0 0; color: #e8e6f5; font-size: 1.05rem;}
.pill {display:inline-block; padding:3px 12px; border-radius:999px; font-size:.8rem;
  background:rgba(255,255,255,.16); color:#fff; margin:10px 6px 0 0;}
.card {border:1px solid rgba(255,255,255,.12); border-radius:14px; padding:14px 16px;
  margin-bottom:10px; background:rgba(255,255,255,.03);}
.card.risky {border-left:6px solid #ef4444;}
.card.caution {border-left:6px solid #f59e0b;}
.card.safe {border-left:6px solid #22c55e;}
.card.not_present {border-left:6px solid #6b7280;}
.card b {font-size:1.02rem;}
.muted {color:#9ca3af; font-size:.88rem;}
.score {text-align:center; padding:18px; border-radius:16px;
  border:1px solid rgba(255,255,255,.12); background:rgba(255,255,255,.03);}
.score .num {font-size:3.2rem; font-weight:800; line-height:1;}
.trust {padding:10px 14px; border-radius:12px; margin-bottom:8px;
  background:rgba(255,255,255,.05); border:1px solid rgba(255,255,255,.12);}
</style>
<div class="hero">
  <h1>📄 Docsy</h1>
  <p>Know before you sign. Ask your document anything, with proof.</p>
  <span class="pill">🔍 Cited answers</span>
  <span class="pill">🚫 Says "I don't know"</span>
  <span class="pill">🚩 Risk report</span>
  <span class="pill">⚡ Hybrid search</span>
</div>
""",
    unsafe_allow_html=True,
)


@st.cache_resource(show_spinner="Reading and indexing document...")
def build_bot(pdf_bytes: bytes, name: str) -> tuple[Answerer, int]:
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / name
        path.write_bytes(pdf_bytes)
        pages = load_pdf(path)
    chunks = split_into_clauses(pages)
    return Answerer(HybridRetriever(chunks)), len(chunks)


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
    c1.markdown("**1. Upload**\n\nInsurance, rent or loan document")
    c2.markdown("**2. Scan risks**\n\nOne click red-flag report")
    c3.markdown("**3. Ask**\n\nAnswers with the exact clause")
    st.stop()

bot, n_chunks = build_bot(pdf_bytes, pdf_name)
chunks = bot.retriever.chunks

m1, m2, m3 = st.columns(3)
m1.metric("Document", pdf_name[:28])
m2.metric("Clauses indexed", n_chunks)
m3.metric("Pages", max(c.page_end for c in chunks))

tab_risk, tab_chat, tab_explore = st.tabs(["🚩 Risk report", "💬 Ask", "🗂️ Clause explorer"])

# ---------------- risk tab ----------------
with tab_risk:
    if st.button("🔎 Analyze risks", type="primary"):
        with st.spinner("Scanning clauses..."):
            try:
                st.session_state["risk"] = analyze(bot.retriever, bot.llm)
            except Exception as e:
                st.error(f"Risk analysis failed: {e}")

    if "risk" in st.session_state:
        score, items = st.session_state["risk"]
        level, color = (
            ("Low", "#22c55e") if score < 34 else ("Medium", "#f59e0b") if score < 67 else ("High", "#ef4444")
        )
        left, right = st.columns([1, 2])
        with left:
            st.markdown(
                f'<div class="score"><div class="muted">RISK SCORE</div>'
                f'<div class="num" style="color:{color}">{score}</div>'
                f'<div style="color:{color};font-weight:700">{level} risk</div></div>',
                unsafe_allow_html=True,
            )
            counts = {v: sum(i.verdict == v for i in items) for v in ("risky", "caution", "safe")}
            st.caption(f"🔴 {counts['risky']}  ·  🟡 {counts['caution']}  ·  🟢 {counts['safe']}")
        with right:
            show = st.radio(
                "Filter",
                ["all", "risky", "caution", "safe", "not_present"],
                horizontal=True,
                label_visibility="collapsed",
            )
        icon = {"risky": "🔴", "caution": "🟡", "safe": "🟢", "not_present": "⚪"}
        order = {"risky": 0, "caution": 1, "safe": 2, "not_present": 3}
        for it in sorted(items, key=lambda i: order.get(i.verdict, 4)):
            if show != "all" and it.verdict != show:
                continue
            st.markdown(
                f'<div class="card {it.verdict}">{icon.get(it.verdict, "⚪")} <b>{it.title}</b> '
                f'<span class="muted">· {it.severity} severity · clause [{it.clause}]</span>'
                f'<div class="muted" style="margin-top:4px">{it.summary}</div></div>',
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


# ---------------- chat tab ----------------
def run_question(q: str) -> None:
    try:
        ans = bot.ask(q, language=language)
    except Exception as e:
        st.session_state["history"].append({"q": q, "error": str(e)})
        return
    st.session_state["history"].append({"q": q, "ans": ans})


st.session_state.setdefault("history", [])

with tab_chat:
    st.caption("Try a suggestion:")
    cols = st.columns(len(SUGGESTED))
    for col, s in zip(cols, SUGGESTED):
        if col.button(s, key=f"sug_{s}", use_container_width=True):
            with st.spinner("Searching clauses..."):
                run_question(s)

    with st.form("ask_form", clear_on_submit=True):
        q = st.text_input("Ask about the document", placeholder="Is knee replacement covered?")
        sent = st.form_submit_button("Ask", type="primary")
    if sent and q.strip():
        with st.spinner("Searching clauses..."):
            run_question(q.strip())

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

# ---------------- explorer tab ----------------
with tab_explore:
    kw = st.text_input("Search clauses (instant, no AI)", placeholder="waiting, refund, ambulance...")
    pool = [c for c in chunks if kw.lower() in (c.text + " " + (c.heading or "")).lower()] if kw else chunks
    st.caption(f"{len(pool)} clauses")
    for c in pool[:40]:
        with st.expander(f"[{c.clause_id or 'preamble'}] {c.heading or ''} · page {c.page_start}"):
            st.text(c.text)