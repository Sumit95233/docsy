from pathlib import Path

import pandas as pd
import streamlit as st

from ..pdf_viewer import render_page_png
from .charts import benchmark_ablation_spec
from .theme_data import SEV_BADGE, VERDICT_META, extract_keywords, highlight_markdown

HERO_SVG = Path(__file__).resolve().parents[3] / "assets" / "hero_visual.svg"


@st.cache_data(max_entries=120, show_spinner=False)
def cached_page_png(
    doc_key: str,
    pdf_bytes: bytes,
    page_no: int,
    highlight_terms: tuple[str, ...],
    zoom: float = 1.6,
) -> bytes:
    """Render and cache highlighted PDF page images per document."""
    _ = doc_key
    return render_page_png(pdf_bytes, page_no, highlight_terms=highlight_terms, zoom=zoom)


def is_dark_theme() -> bool:
    """Safely detect active Streamlit theme mode (defaults to dark if unknown)."""
    try:
        t = st.context.theme.type
        if t in ("light", "dark"):
            return t == "dark"
    except Exception:
        pass
    return True


def open_clause_drawer(
    *,
    doc_key: str,
    pdf_bytes: bytes,
    total_pages: int,
    chunk,
    highlight_words: list[str] | None = None,
    risk_item=None,
    on_ask_callback=None,
) -> None:
    """Open a right-side inspector drawer showing clause text + highlighted PDF page."""
    cid = chunk.clause_id or f"p{chunk.page_start}"
    title = f"Clause [{cid}]"

    @st.dialog(title, icon=":material/article:", position="right", width="large")
    def _drawer() -> None:
        badges = [f":blue-badge[:material/tag: {cid}]"]
        page_lbl = (
            f"Page {chunk.page_start}"
            if chunk.page_start == chunk.page_end
            else f"Pages {chunk.page_start}–{chunk.page_end}"
        )
        badges.append(f":gray-badge[:material/menu_book: {page_lbl}]")
        badges.append(f":gray-badge[{len(chunk.text.split())} words]")
        if risk_item is not None:
            v_meta = VERDICT_META.get(risk_item.verdict, VERDICT_META["not_present"])
            badges.append(v_meta["badge"])
            badges.append(SEV_BADGE.get(risk_item.severity, ""))
        st.markdown(" ".join(b for b in badges if b))

        if chunk.heading:
            st.subheader(chunk.heading, anchor=False)

        if risk_item is not None and risk_item.summary:
            with st.container(border=True):
                st.markdown(f"**Risk finding — {risk_item.title}**")
                st.write(risk_item.summary)
                if on_ask_callback is not None:
                    if st.button(
                        "Ask DocSy about this clause",
                        icon=":material/forum:",
                        type="primary",
                        key=f"drawer_ask_{risk_item.id}",
                        on_click=on_ask_callback,
                        args=(
                            f"Explain the exact impact, numbers, and any exceptions for "
                            f"{risk_item.title} in clause [{cid}].",
                        ),
                    ):
                        st.rerun()

        words = highlight_words or (extract_keywords(risk_item.title) if risk_item else [])
        view_mode = st.segmented_control(
            "Inspector view",
            ["PDF + text", "PDF only", "Text only"],
            default="PDF + text",
            required=True,
            label_visibility="collapsed",
            key=f"drawer_mode_{doc_key}_{cid}_{chunk.page_start}",
        )

        # Track page offset if clause spans multiple pages.
        page_key = f"drawer_pg_{doc_key}_{cid}_{chunk.page_start}"
        st.session_state.setdefault(page_key, chunk.page_start)
        cur_page = max(1, min(total_pages, int(st.session_state[page_key])))

        def _render_text() -> None:
            with st.container(border=True):
                st.caption("Extracted clause text (matched terms highlighted)")
                st.markdown(highlight_markdown(chunk.text, words))
                st.download_button(
                    "Download clause (.txt)",
                    f"[{cid}] {chunk.heading or ''}\nPages: {page_lbl}\n\n{chunk.text}",
                    file_name=f"clause_{cid.replace('.', '_')}.txt",
                    mime="text/plain",
                    icon=":material/download:",
                    key=f"drawer_dl_{doc_key}_{cid}",
                    width="stretch",
                )

        def _render_pdf() -> None:
            with st.container(border=True):
                with st.container(
                    horizontal=True,
                    horizontal_alignment="distribute",
                    vertical_alignment="center",
                ):
                    st.caption(f"Source PDF · page {cur_page} of {total_pages}")
                    with st.container(horizontal=True, width="content", gap="xsmall"):
                        if st.button(
                            "",
                            icon=":material/chevron_left:",
                            disabled=cur_page <= 1,
                            key=f"drawer_prev_{doc_key}_{cid}",
                            help="Previous page",
                        ):
                            st.session_state[page_key] = cur_page - 1
                            st.rerun(scope="fragment")
                        if st.button(
                            "",
                            icon=":material/chevron_right:",
                            disabled=cur_page >= total_pages,
                            key=f"drawer_next_{doc_key}_{cid}",
                            help="Next page",
                        ):
                            st.session_state[page_key] = cur_page + 1
                            st.rerun(scope="fragment")

                hl_terms = tuple(words[:6])
                with st.skeleton(height=420):
                    png = cached_page_png(doc_key, pdf_bytes, cur_page, hl_terms, zoom=1.6)
                    st.image(
                        png,
                        alt=f"PDF page {cur_page} showing clause {cid} with matching terms highlighted",
                        width="stretch",
                    )

        if view_mode == "Text only":
            _render_text()
        elif view_mode == "PDF only":
            _render_pdf()
        else:
            _render_pdf()
            _render_text()

    _drawer()


def render_retrieval_trace(answer, *, expanded: bool = False) -> None:
    """Render DocSy's Hybrid RRF + Citation Verification pipeline as a compact timeline."""
    n_ret = len(answer.trace)
    n_ok = len(answer.citations)
    n_drop = len(answer.dropped_citations)
    if answer.abstained:
        summary = f"Evidence check · Abstained ({n_ret} clauses scanned)"
    else:
        drop_note = f" · {n_drop} ungrounded dropped" if n_drop else ""
        summary = f"Hybrid RRF · {n_ret} scanned · {n_ok} verified cite{'s' if n_ok != 1 else ''}{drop_note}"

    with st.status(summary, type="compact", state="complete", expanded=expanded):
        with st.status("Dense + keyword retrieval (Hybrid RRF)", type="step", state="complete"):
            if answer.trace:
                rows = []
                for rank, d in enumerate(answer.trace, start=1):
                    c = d["chunk"]
                    rows.append(
                        {
                            "Rank": rank,
                            "Clause": c.clause_id or f"p{c.page_start}",
                            "Page": c.page_start,
                            "Vector rank": f"#{d['vector_rank']}" if d["vector_rank"] else "—",
                            "Cosine": round(d["vector_score"], 3) if d["vector_score"] is not None else None,
                            "BM25 rank": f"#{d['bm25_rank']}" if d["bm25_rank"] else "—",
                            "RRF": round(d["rrf_score"], 4),
                        }
                    )
                st.dataframe(
                    pd.DataFrame(rows),
                    hide_index=True,
                    alt="Hybrid retrieval rank breakdown comparing vector, BM25, and RRF scores",
                )
            else:
                st.caption("No candidate clauses were ranked.")

        with st.status("Citation verification & abstention check", type="step", state="complete"):
            if answer.abstained:
                st.markdown(f":orange-badge[:material/block: Abstained] {answer.abstain_reason}")
            else:
                cites_str = " ".join(f":green-badge[[{c}]]" for c in answer.citations) or "None cited"
                st.markdown(f"**Verified citations:** {cites_str}")
                if answer.dropped_citations:
                    dropped_str = " ".join(f":red-badge[[{c}]]" for c in answer.dropped_citations)
                    st.markdown(f"**Dropped (not in retrieved context):** {dropped_str}")
                else:
                    st.caption("Zero invented citations detected.")


def render_welcome_screen(*, sample_exists: bool, on_load_sample) -> None:
    """Flagship landing state before a PDF is loaded."""
    left, right = st.columns([1.28, 1], gap="large", vertical_alignment="center")
    with left:
        st.markdown(":primary-badge[:material/verified_user: Citation-grounded RAG]")
        st.title("Know before you sign.", anchor=False)
        st.markdown(
            "Upload an insurance policy, rental lease, or loan agreement. "
            "**DocSy** scans for risky clauses, answers questions in plain language, "
            "and proves every claim with the **exact highlighted PDF page** — "
            "or honestly says *\"I don't know\"*."
        )
        st.space("small")
        with st.container(horizontal=True, vertical_alignment="center"):
            if sample_exists:
                st.button(
                    "Try sample health policy",
                    icon=":material/bolt:",
                    type="primary",
                    on_click=on_load_sample,
                    key="hero_sample_btn",
                )
            st.caption("Or upload your own PDF from the left sidebar.")

        st.space("xsmall")
        st.markdown(
            ":gray-badge[:material/health_and_safety: Insurance policies] "
            ":gray-badge[:material/home: Rental leases] "
            ":gray-badge[:material/account_balance: Loan terms] "
            ":gray-badge[:material/translate: EN · HI · Hinglish]"
        )

    with right:
        if HERO_SVG.exists():
            st.image(
                str(HERO_SVG),
                alt="DocSy illustration showing a contract clause highlighted with verified citation and risk flags",
                width="stretch",
            )

    st.space("medium")

    # 3-step workflow cards
    steps = [
        (
            ":material/upload_file:",
            "1. Upload & index",
            "Strips repeated headers/footers and parses hierarchical legal IDs like `9.A.2` and `8.B.4`.",
        ),
        (
            ":material/flag:",
            "2. Scan red flags",
            "Checks 10 consumer risk patterns with a weighted 0–100 score, interactive charts, and PDF proof.",
        ),
        (
            ":material/fact_check:",
            "3. Ask with proof",
            "Hybrid RRF retrieval + verified citations + abstention guardrails prevent hallucinated answers.",
        ),
    ]
    with st.grid(3, gap="medium"):
        for icon, heading, body in steps:
            with st.container(border=True, height="stretch"):
                st.markdown(f":primary[{icon}]  **{heading}**")
                st.caption(body)

    st.space("small")

    # Measured reliability showcase (from DocSy README benchmark)
    c1, c2 = st.columns([1.25, 1], gap="medium", vertical_alignment="top")
    with c1:
        with st.container(border=True, height="stretch"):
            st.markdown("**Why Hybrid RRF beats single-mode search**")
            st.caption("Retrieval ablation on 38 labelled policy questions (DocSy eval suite)")
            st.echarts_chart(
                benchmark_ablation_spec(),
                height=240,
                alt="Grouped bar chart comparing Vector only, BM25 only, and Hybrid RRF: Hybrid leads with 1.00 hit@5, 0.99 recall@5, and 0.93 MRR",
            )
    with c2:
        with st.container(border=True, height="stretch"):
            st.markdown("**Answer reliability benchmark**")
            st.caption("Measured on 46 questions (38 answerable, 8 unanswerable)")
            st.space("xsmall")
            with st.grid(2, gap="small"):
                st.metric("Correct refusals", "8 / 8", "0 guesses", border=True, height="stretch")
                st.metric("False refusals", "0 / 38", "100% recall", border=True, height="stretch")
                st.metric("Valid citations", "37 / 38", "Verified IDs", border=True, height="stretch")
                st.metric("MRR (Hybrid)", "0.93", "+0.07 vs vec", border=True, height="stretch")
            st.caption(
                ":material/info: Self-authored evaluation on 1 health policy PDF; results compare methods relatively."
            )
