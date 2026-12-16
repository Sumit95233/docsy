import tempfile
from pathlib import Path

import streamlit as st

from docsy.generation.answerer import Answerer
from docsy.generation.confidence import BADGE
from docsy.ingestion.clause_splitter import split_into_clauses
from docsy.ingestion.loader import load_pdf
from docsy.retrieval.hybrid import HybridRetriever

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

question = st.chat_input("Ask about the document, e.g. 'Is knee replacement covered?'")
if question:
    st.chat_message("user").write(question)
    with st.chat_message("assistant"):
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