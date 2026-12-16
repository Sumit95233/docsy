import tempfile
from pathlib import Path

import streamlit as st

from docsy.generation.answerer import Answerer
from docsy.generation.confidence import BADGE
from docsy.ingestion.clause_splitter import split_into_clauses
from docsy.ingestion.loader import load_pdf
from docsy.retrieval.hybrid import HybridRetriever
from docsy.risk.analyzer import analyze

st.set_page_config(page_title="Docsy", page_icon="📄", layout="wide")
st.title("📄 Docsy")
st.caption("Know before you sign. Ask your document anything, with proof.")


@st.cache_resource(show_spinner="Reading and indexing document...")
def build_bot(pdf_bytes: bytes, name: str) -> tuple[Answerer, int]:
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / name
        path.write_bytes(pdf_bytes)
        pages = load_pdf(path)
    chunks = split_into_clauses(pages)
    return Answerer(HybridRetriever(chunks)), len(chunks)


with st.sidebar:
    st.header("Document")
    uploaded = st.file_uploader("Upload a PDF (public documents only)", type="pdf")
    language = st.selectbox("Answer language", ["English", "Hindi", "Hinglish"])
    st.info("Free Gemini tier: do not upload personal or confidential documents.")

if not uploaded:
    st.write("Upload a rental agreement, loan terms or insurance policy to begin.")
    st.stop()

bot, n_chunks = build_bot(uploaded.getvalue(), uploaded.name)
st.success(f"Indexed {n_chunks} clauses from {uploaded.name}")

tab_risk, tab_chat = st.tabs(["🚩 Risk report", "💬 Ask"])

with tab_risk:
    st.caption("AI-generated review of the clauses. Not legal advice.")
    if st.button("Analyze risks"):
        with st.spinner("Scanning clauses..."):
            try:
                st.session_state["risk"] = analyze(bot.retriever, bot.llm)
            except Exception as e:
                st.error(f"Risk analysis failed: {e}")
    if "risk" in st.session_state:
        score, items = st.session_state["risk"]
        st.metric("Risk score (higher = riskier)", f"{score}/100")
        icon = {"risky": "🔴", "caution": "🟡", "safe": "🟢", "not_present": "⚪"}
        for it in items:
            st.markdown(
                f"{icon.get(it.verdict, '⚪')} **{it.title}** "
                f"({it.severity} severity) `[{it.clause}]`"
            )
            st.caption(it.summary)

with tab_chat:
    question = st.text_input("Ask about the document", placeholder="Is knee replacement covered?")
    if question:
        with st.spinner("Searching clauses..."):
            try:
                ans = bot.ask(question, language=language)
            except Exception as e:
                st.error(f"LLM error: {e}")
                st.stop()
        st.markdown(f"**Trust:** {BADGE[ans.trust]} (similarity {ans.top_score:.2f})")
        st.write(ans.text)
        if ans.sources:
            st.markdown("**Source clauses**")
            for c in ans.sources:
                label = f"[{c.clause_id or 'p' + str(c.page_start)}] {c.heading or ''} (page {c.page_start})"
                with st.expander(label):
                    st.text(c.text)