import sys

sys.path.insert(0, "src")

import hashlib
import html
import re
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
SUGGESTED = {
    "Coverage": ["Is knee replacement covered?", "Is maternity covered?"],
    "Costs": ["What is the room rent limit?", "Can I cancel and get a refund?"],
    "Exclusions": ["Is cricket injury covered?", "Is dental treatment covered?"],
}
STOP = {"the", "is", "are", "a", "an", "of", "to", "and", "for", "in", "on", "my", "i", "can", "what", "does", "do", "how"}
SEV_W = {"high": 3, "medium": 2, "low": 1}
ICON = {"risky": "🔴", "caution": "🟡", "safe": "🟢", "not_present": "⚪"}
COLOR = {"risky": "#f43f5e", "caution": "#f59e0b", "safe": "#22c55e", "not_present": "#6b7280"}

st.set_page_config(
    page_title="Docsy: know before you sign",
    page_icon="📄",
    layout="wide",
    initial_sidebar_state="auto",
)

CSS = """
<style>
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap');
:root{
  --bg:#07070d; --surface:rgba(255,255,255,.05); --line:rgba(255,255,255,.11);
  --text:#ecebf7; --muted:#a09eC0; --primary:#7c5cff; --pink:#ff5ca8; --teal:#2dd4bf; --r:20px;
}
*{box-sizing:border-box}
html,body,.stApp,[class*="css"]{font-family:'Inter',system-ui,sans-serif;color:var(--text)}
h1,h2,h3,.display{font-family:'Plus Jakarta Sans','Inter',sans-serif;letter-spacing:-.02em}
html,body{overflow-x:hidden}
.stApp{min-height:100dvh;background:
  radial-gradient(900px 560px at 6% -10%,rgba(124,92,255,.36),transparent 60%),
  radial-gradient(760px 540px at 104% 2%,rgba(255,92,168,.24),transparent 60%),
  radial-gradient(820px 620px at 50% 125%,rgba(45,212,191,.18),transparent 60%),var(--bg)}
header[data-testid="stHeader"]{background:transparent}
.block-container{padding:1.1rem 1.2rem 3rem;max-width:1200px}
section[data-testid="stSidebar"]{background:rgba(11,11,22,.86);backdrop-filter:blur(16px);border-right:1px solid var(--line)}
p,li,span,div{overflow-wrap:anywhere}

/* glass */
.glass{background:var(--surface);border:1px solid var(--line);border-radius:var(--r);
  backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);
  box-shadow:0 16px 44px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.08);
  transition:transform .25s ease,border-color .25s ease,box-shadow .25s ease}
@media (hover:hover){
 .lift:hover{transform:translateY(-4px);border-color:rgba(255,255,255,.28);box-shadow:0 26px 60px rgba(0,0,0,.5)}
}

/* hero */
.hero{display:grid;grid-template-columns:1fr auto;align-items:center;gap:20px;
  padding:clamp(22px,4vw,44px);margin-bottom:16px;
  background:linear-gradient(135deg,rgba(124,92,255,.26),rgba(255,92,168,.13))}
.eyebrow{display:inline-block;font-size:.7rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;
  color:#cfc6ff;padding:5px 12px;border:1px solid var(--line);border-radius:999px;background:rgba(255,255,255,.06)}
.hero h1{margin:14px 0 8px;font-size:clamp(2.2rem,7vw,3.6rem);font-weight:800;line-height:1.02;
  background:linear-gradient(92deg,#fff 0%,#cdbfff 45%,#ff9ccc 75%,#fff 100%);background-size:300% 100%;
  -webkit-background-clip:text;background-clip:text;color:transparent;animation:shine 7s linear infinite}
.hero p{margin:0;color:#d4d1ea;font-size:clamp(.95rem,2.4vw,1.1rem);max-width:520px;line-height:1.5}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.chip{padding:6px 13px;border-radius:999px;font-size:.78rem;font-weight:500;background:rgba(255,255,255,.09);
  border:1px solid var(--line);white-space:nowrap}
@keyframes shine{to{background-position:300% 0}}
.scene{perspective:900px;width:200px;height:170px}
.stack{position:relative;width:100%;height:100%;transform-style:preserve-3d;animation:spin 14s ease-in-out infinite}
.sheet{position:absolute;left:40px;top:8px;width:120px;height:148px;border-radius:14px;
  background:linear-gradient(160deg,#fff,#d9d2ff);box-shadow:0 20px 44px rgba(0,0,0,.5)}
.sheet i{position:absolute;left:14px;right:14px;height:7px;border-radius:4px;background:rgba(80,60,170,.32)}
.sheet i:nth-child(1){top:24px}.sheet i:nth-child(2){top:44px;right:36px}.sheet i:nth-child(3){top:64px}
.sheet i:nth-child(4){top:84px;right:46px}.sheet i:nth-child(5){top:106px;background:rgba(244,63,94,.65)}
.s1{transform:translateZ(-50px) rotateY(-8deg);opacity:.5}.s2{transform:translateZ(-20px) rotateY(-4deg);opacity:.78}
.s3{transform:translateZ(14px);animation:bob 4s ease-in-out infinite}
@keyframes spin{0%,100%{transform:rotateX(14deg) rotateY(-26deg)}50%{transform:rotateX(8deg) rotateY(24deg)}}
@keyframes bob{50%{transform:translateZ(30px) translateY(-8px)}}

/* stats grid */
.stats{display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:12px;margin-bottom:18px}
.stat{padding:14px 18px;min-width:0}
.stat .k{font-size:.68rem;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);font-weight:600}
.stat .v{font-family:'Plus Jakarta Sans';font-size:clamp(1.05rem,3vw,1.7rem);font-weight:800;margin-top:4px;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

/* steps (empty state) */
.steps{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.step{padding:20px}
.step .ic{font-size:1.8rem}.step .t{font-family:'Plus Jakarta Sans';font-weight:700;font-size:1.1rem;margin-top:6px}

/* tabs */
.stTabs [data-baseweb="tab-list"]{gap:4px;background:var(--surface);padding:5px;border-radius:16px;border:1px solid var(--line);
  overflow-x:auto;max-width:100%;scrollbar-width:none}
.stTabs [data-baseweb="tab-list"]::-webkit-scrollbar{display:none}
.stTabs [data-baseweb="tab"]{height:42px;border-radius:12px;padding:0 16px;font-weight:600;color:var(--muted);white-space:nowrap}
.stTabs [aria-selected="true"]{background:linear-gradient(90deg,rgba(124,92,255,.95),rgba(255,92,168,.88));color:#fff}
.stTabs [data-baseweb="tab-highlight"],.stTabs [data-baseweb="tab-border"]{display:none}

/* buttons / inputs */
.stButton>button,.stDownloadButton>button,.stFormSubmitButton>button{border-radius:14px;border:1px solid var(--line);
  font-weight:600;background:var(--surface);min-height:44px;transition:all .2s ease;white-space:normal}
@media (hover:hover){
 .stButton>button:hover,.stDownloadButton>button:hover{transform:translateY(-2px);border-color:var(--primary);
  box-shadow:0 12px 28px rgba(124,92,255,.36)}
}
.stButton>button[kind="primary"],.stFormSubmitButton>button[kind="primaryFormSubmit"]{
  background:linear-gradient(90deg,var(--primary),var(--pink));border:none;color:#fff}
.stTextInput input{border-radius:14px;background:var(--surface);border:1px solid var(--line);min-height:44px;font-size:16px}

/* risk */
@property --p{syntax:'<number>';inherits:false;initial-value:0}
.gauge-card{padding:22px;text-align:center}
.gauge{--p:0;width:min(176px,56vw);aspect-ratio:1;margin:8px auto 12px;border-radius:50%;display:grid;place-items:center;
  background:conic-gradient(var(--col) calc(var(--p)*1%),rgba(255,255,255,.08) 0);
  animation:fill 1.4s cubic-bezier(.2,.8,.2,1) forwards;box-shadow:0 0 46px var(--glow)}
.gauge::before{content:"";width:78%;aspect-ratio:1;border-radius:50%;background:#0c0c1a;grid-area:1/1}
.gauge span{grid-area:1/1;z-index:1;font-family:'Plus Jakarta Sans';font-size:clamp(2.2rem,8vw,3rem);font-weight:800}
@keyframes fill{from{--p:0}to{--p:var(--target)}}
.bar{height:8px;border-radius:99px;background:rgba(255,255,255,.08);overflow:hidden;margin:4px 0 12px}
.bar>div{height:100%;border-radius:99px}
.rcard{padding:14px 18px;margin-bottom:12px;border-left:5px solid var(--c)}
.rcard .t{font-weight:600;font-size:1rem}
.tag{display:inline-block;padding:2px 10px;margin-left:6px;border-radius:999px;font-size:.66rem;font-weight:700;
  text-transform:uppercase;letter-spacing:.06em;background:rgba(255,255,255,.1)}
.muted{color:var(--muted);font-size:.88rem;line-height:1.5}
.top3{padding:16px 20px;margin-bottom:14px;background:linear-gradient(135deg,rgba(244,63,94,.14),rgba(255,255,255,.03))}
.top3 li{margin:6px 0}

/* chat */
.trust{padding:12px 16px;margin-bottom:10px}
.meter{height:6px;border-radius:99px;background:rgba(255,255,255,.08);margin-top:8px;overflow:hidden}
.meter>div{height:100%;border-radius:99px}
.src{white-space:pre-wrap;font-size:.9rem;line-height:1.55;color:#dcdaf2}
mark{background:rgba(255,200,60,.28);color:#ffe9a8;border-radius:4px;padding:0 3px}
.group{font-size:.7rem;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);font-weight:600;margin:6px 0 2px}

/* ---------- tablet ---------- */
@media (max-width:900px){
  .stats{grid-template-columns:1fr 1fr}
  .stats .stat:first-child{grid-column:1/-1}
}
/* ---------- phone ---------- */
@media (max-width:640px){
  .block-container{padding:.7rem .75rem 2.5rem}
  .hero{grid-template-columns:1fr;padding:22px 18px}
  .scene{display:none}
  .chip{font-size:.72rem;padding:5px 11px}
  .steps{grid-template-columns:1fr}
  .stat{padding:12px 14px}
  .gauge-card{padding:16px}
  /* make streamlit columns stack cleanly */
  div[data-testid="stHorizontalBlock"]{flex-wrap:wrap !important;gap:.5rem !important}
  div[data-testid="stHorizontalBlock"]>div[data-testid="stColumn"]{min-width:100% !important;flex:1 1 100% !important}
  .stTabs [data-baseweb="tab"]{padding:0 12px;height:40px;font-size:.9rem}
  [data-testid="stChatMessage"]{padding:.5rem .25rem}
}
@media (prefers-reduced-motion:reduce){
  *{animation:none !important;transition:none !important}
  .gauge{--p:var(--target)}
}
</style>
"""

HERO = """
<div class="glass hero">
  <div>
    <span class="eyebrow">● Citation-grounded RAG</span>
    <h1>Docsy</h1>
    <p>Know before you sign. Ask your document anything and get the exact clause as proof.</p>
    <div class="chips">
      <span class="chip">🔍 Cited answers</span><span class="chip">🚫 Says "I don't know"</span>
      <span class="chip">🚩 Risk report</span><span class="chip">⚡ Hybrid search</span>
    </div>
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


def keywords(q: str) -> list[str]:
    return [w for w in re.findall(r"[a-zA-Z0-9]{3,}", q.lower()) if w not in STOP]


def highlight(text: str, words: list[str]) -> str:
    out = html.escape(text)
    for w in sorted({w for w in words if w}, key=len, reverse=True):
        out = re.sub(f"(?i)({re.escape(html.escape(w))})", r"<mark>\1</mark>", out)
    return out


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
    st.markdown("### 📂 Document")
    uploaded = st.file_uploader("Upload a PDF (public documents only)", type="pdf")
    if SAMPLE.exists() and st.button("✨ Try sample health policy", use_container_width=True):
        st.session_state["use_sample"] = True
    language = st.selectbox("🌐 Answer language", ["English", "Hindi", "Hinglish"])
    if st.button("🧹 Clear chat", use_container_width=True):
        st.session_state["history"] = []
    st.info("Free Gemini tier: do not upload personal or confidential documents.")
    st.caption("AI-generated review. Not legal advice.")

if uploaded:
    pdf_bytes, pdf_name = uploaded.getvalue(), uploaded.name
    st.session_state["use_sample"] = False
elif st.session_state.get("use_sample") and SAMPLE.exists():
    pdf_bytes, pdf_name = SAMPLE.read_bytes(), SAMPLE.name
else:
    st.markdown("### 👈 Upload a PDF or try the sample policy")
    st.caption("On a phone, open the sidebar with the arrow at the top-left.")
    steps = [
        ("📤", "1. Upload", "Insurance, rent or loan document"),
        ("🚩", "2. Scan risks", "One-click red-flag report"),
        ("💬", "3. Ask", "Answers with the exact clause"),
    ]
    html_steps = "".join(
        f'<div class="glass lift step"><div class="ic">{i}</div><div class="t">{t}</div>'
        f'<div class="muted">{d}</div></div>' for i, t, d in steps
    )
    st.markdown(f'<div class="steps">{html_steps}</div>', unsafe_allow_html=True)
    st.stop()

doc_key = hashlib.md5(pdf_bytes).hexdigest()
bot, n_chunks = build_bot(pdf_bytes, pdf_name)
chunks = bot.retriever.chunks

stat_items = [
    ("Document", html.escape(pdf_name)),
    ("Clauses", n_chunks),
    ("Pages", max(c.page_end for c in chunks)),
    ("Mode", "Hybrid RRF"),
]
st.markdown(
    '<div class="stats">'
    + "".join(f'<div class="glass stat"><div class="k">{k}</div><div class="v">{v}</div></div>'
              for k, v in stat_items)
    + "</div>",
    unsafe_allow_html=True,
)

tab_risk, tab_chat, tab_explore = st.tabs(["🚩 Risk report", "💬 Ask", "🗂️ Clauses"])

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
            else ("High", "#f43f5e", "rgba(244,63,94,.45)")
        )
        n = {v: sum(i.verdict == v for i in items) for v in ICON}
        left, right = st.columns([1, 2.2], gap="large")
        with left:
            bars = "".join(
                f'<div class="muted" style="text-align:left">{ICON[v]} {v} · {n[v]}</div>'
                f'<div class="bar"><div style="width:{100 * n[v] / max(len(items), 1)}%;background:{COLOR[v]}"></div></div>'
                for v in ("risky", "caution", "safe")
            )
            st.markdown(
                f'<div class="glass gauge-card"><div class="muted">RISK SCORE</div>'
                f'<div class="gauge" style="--target:{score};--col:{col};--glow:{glow}"><span>{score}</span></div>'
                f'<div class="display" style="color:{col};font-weight:800;font-size:1.2rem;margin-bottom:14px">{level} risk</div>'
                f"{bars}</div>",
                unsafe_allow_html=True,
            )
        with right:
            top = sorted([i for i in items if i.verdict == "risky"],
                         key=lambda i: -SEV_W.get(i.severity, 0))[:3]
            if top:
                lis = "".join(
                    f"<li><b>{html.escape(i.title)}</b> <span class='muted'>[{html.escape(i.clause)}]</span><br>"
                    f"<span class='muted'>{html.escape(i.summary)}</span></li>" for i in top)
                st.markdown(f'<div class="glass top3"><div class="display" style="font-weight:700">'
                            f"⚠️ Check these first</div><ol style='padding-left:18px'>{lis}</ol></div>",
                            unsafe_allow_html=True)
            show = st.radio("Filter", ["all", "risky", "caution", "safe", "not_present"],
                            horizontal=True, label_visibility="collapsed")
            order = {"risky": 0, "caution": 1, "safe": 2, "not_present": 3}
            for it in sorted(items, key=lambda i: (order.get(i.verdict, 4), -SEV_W.get(i.severity, 0))):
                if show != "all" and it.verdict != show:
                    continue
                st.markdown(
                    f'<div class="glass lift rcard" style="--c:{COLOR.get(it.verdict, "#6b7280")}">'
                    f'{ICON.get(it.verdict, "⚪")} <span class="t">{html.escape(it.title)}</span>'
                    f'<span class="tag">{html.escape(it.severity)}</span>'
                    f'<span class="muted"> · clause [{html.escape(it.clause)}]</span>'
                    f'<div class="muted" style="margin-top:6px">{html.escape(it.summary)}</div></div>',
                    unsafe_allow_html=True)
        md = [f"# Docsy risk report: {pdf_name}", f"_{datetime.now():%Y-%m-%d}_", "",
              f"**Risk score: {score}/100 ({level})**", ""]
        md += [f"- {ICON.get(i.verdict, '')} **{i.title}** [{i.clause}]: {i.summary}" for i in items]
        md.append("\n_AI-generated, not legal advice._")
        st.download_button("⬇️ Download report (.md)", "\n".join(md),
                           file_name="docsy_risk_report.md", mime="text/markdown")
    else:
        st.caption("Tap **Analyze risks** to scan waiting periods, caps, exclusions and penalties.")

# ---------------- chat tab ----------------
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
    for group, qs in SUGGESTED.items():
        st.markdown(f'<div class="group">{group}</div>', unsafe_allow_html=True)
        cols = st.columns(len(qs))
        for col, s in zip(cols, qs):
            if col.button(s, key=f"sug_{s}", use_container_width=True):
                with st.spinner("Searching clauses..."):
                    run_question(s, language)

    with st.form("ask_form", clear_on_submit=True):
        q = st.text_input("Ask about the document", placeholder="e.g. Is joint replacement covered right away?")
        sent = st.form_submit_button("Ask", type="primary", use_container_width=True)
    if sent and q.strip():
        with st.spinner("Searching clauses..."):
            run_question(q.strip(), language)

    hist = st.session_state["history"]
    if hist:
        log = [f"# Docsy chat: {pdf_name}", ""]
        for t in hist:
            log += [f"**Q:** {t['q']}", f"**A:** {t['ans'].text if 'ans' in t else t.get('error', '')}", ""]
        st.download_button("⬇️ Download chat (.md)", "\n".join(log), file_name="docsy_chat.md",
                           mime="text/markdown")

    for turn in reversed(hist):
        st.chat_message("user").write(turn["q"])
        with st.chat_message("assistant"):
            if "error" in turn:
                st.error(f"LLM error: {turn['error']}")
                continue
            a = turn["ans"]
            pct, color = {"high": (100, "#22c55e"), "medium": (62, "#f59e0b"), "low": (22, "#f43f5e")}[a.trust]
            st.markdown(
                f'<div class="glass trust"><b>Trust:</b> {BADGE[a.trust]} '
                f'<span class="muted">· similarity {a.top_score:.2f}</span>'
                f'<div class="meter"><div style="width:{pct}%;background:{color}"></div></div></div>',
                unsafe_allow_html=True)
            st.write(a.text)
            words = keywords(turn["q"])
            for c in a.sources:
                label = f"[{c.clause_id or 'p' + str(c.page_start)}] {c.heading or ''} · page {c.page_start}"
                with st.expander(f"📌 {label}"):
                    st.markdown(f'<div class="src">{highlight(c.text, words)}</div>', unsafe_allow_html=True)


with tab_chat:
    chat_ui()

# ---------------- explorer tab ----------------
with tab_explore:
    c1, c2 = st.columns([3, 1])
    kw = c1.text_input("Search clauses (instant, no AI)", placeholder="waiting, refund, ambulance...")
    sections = sorted({(c.clause_id or "preamble").split(".")[0] for c in chunks},
                      key=lambda s: (not s.isdigit(), int(s) if s.isdigit() else 0))
    sec = c2.selectbox("Section", ["all"] + sections)
    pool = [c for c in chunks
            if (sec == "all" or (c.clause_id or "preamble").split(".")[0] == sec)
            and (not kw or kw.lower() in (c.text + " " + (c.heading or "")).lower())]
    st.caption(f"{len(pool)} clauses")
    for c in pool[:40]:
        with st.expander(f"[{c.clause_id or 'preamble'}] {c.heading or ''} · page {c.page_start}"):
            st.markdown(f'<div class="src">{highlight(c.text, [kw] if kw else [])}</div>',
                        unsafe_allow_html=True)