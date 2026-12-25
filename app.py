import sys

sys.path.insert(0, "src")

import hashlib
import tempfile
import uuid
from pathlib import Path

import pandas as pd
import streamlit as st
import yaml

from docsy.generation.answerer import Answerer
from docsy.ingestion.clause_splitter import split_into_clauses
from docsy.ingestion.loader import load_pdf
from docsy.pdf_viewer import detect_doc_type, get_pdf_meta, parse_skip_pages
from docsy.retrieval.embedder import Embedder
from docsy.retrieval.hybrid import HybridRetriever
from docsy.risk.analyzer import PATTERNS, analyze
from docsy.ui.charts import (
    retrieval_scores_spec,
    risk_gauge_spec,
    section_density_spec,
    severity_stack_spec,
    verdict_donut_spec,
)
from docsy.ui.components import (
    cached_page_png,
    is_dark_theme,
    open_clause_drawer,
    render_retrieval_trace,
    render_welcome_screen,
)
from docsy.ui.theme_data import (
    DOC_META,
    SEV_BADGE,
    SEV_WEIGHT,
    TRUST_META,
    VERDICT_META,
    build_followups,
    chat_transcript_markdown,
    extract_keywords,
    find_chunk_for_clause,
    highlight_markdown,
    risk_level_info,
    risk_report_json,
    risk_report_markdown,
)

ROOT = Path(__file__).resolve().parent
SAMPLE = ROOT / "data" / "samples" / "health_insurance_policy.pdf"
LOGO_SVG = ROOT / "assets" / "logo.svg"

VIEW_OPTIONS = ["risk", "ask", "clauses", "pdf"]
VIEW_LABELS = {
    "risk": ":material/flag: Risk report",
    "ask": ":material/forum: Ask DocSy",
    "clauses": ":material/article: Clauses",
    "pdf": ":material/menu_book: PDF viewer",
}
CLAUSE_PAGE_SIZE = 12

st.set_page_config(
    page_title="DocSy — know before you sign",
    page_icon=":material/verified_user:",
    layout="wide",
    initial_sidebar_state="auto",
)

if LOGO_SVG.exists():
    st.logo(str(LOGO_SVG), size="large")


def init_state() -> None:
    st.session_state.setdefault("use_sample", False)
    st.session_state.setdefault("chats", {})
    st.session_state.setdefault("risk_reports", {})
    st.session_state.setdefault("queued_question", None)
    st.session_state.setdefault("pdf_pages", {})
    st.session_state.setdefault("pdf_highlights", {})
    st.session_state.setdefault("skip_pages_spec", "")
    st.session_state.setdefault("view", "risk")
    st.session_state.setdefault("active_file_hash", None)


init_state()


# ---------------- cached resources & data ----------------
@st.cache_resource(max_entries=1, show_spinner="Loading search model (first run only)...")
def get_embedder() -> Embedder:
    return Embedder()


@st.cache_data(max_entries=32, show_spinner=False)
def cached_pdf_meta(file_hash: str, pdf_bytes: bytes) -> dict:
    _ = file_hash
    return get_pdf_meta(pdf_bytes)


@st.cache_data(max_entries=1, show_spinner=False)
def load_risk_patterns() -> list[dict]:
    return yaml.safe_load(PATTERNS.read_text(encoding="utf-8"))


@st.cache_resource(max_entries=8, show_spinner=False)
def build_bot(
    doc_key: str,
    pdf_bytes: bytes,
    name: str,
    skip_pages: tuple[int, ...],
) -> tuple[Answerer, int, int, str]:
    _ = doc_key
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / Path(name).name
        path.write_bytes(pdf_bytes)
        pages = load_pdf(path, skip_pages=set(skip_pages) if skip_pages else None)
    chunks = split_into_clauses(pages)
    if not chunks:
        raise ValueError(
            "No extractable text was found. DocSy currently supports digital PDFs (OCR is on the roadmap)."
        )
    joined = "\n".join(p.text for p in pages[:12])
    word_count = sum(len(p.text.split()) for p in pages)
    doc_type = detect_doc_type(joined)
    retriever = HybridRetriever(chunks, embedder=get_embedder())
    return Answerer(retriever), len(pages), word_count, doc_type


@st.cache_resource(max_entries=12, show_spinner=False)
def cached_risk(doc_key: str, _bot: Answerer):
    _ = doc_key
    return analyze(_bot.retriever, _bot.llm)


# ---------------- callbacks ----------------
def load_sample_cb() -> None:
    st.session_state["use_sample"] = True
    st.session_state["skip_pages_spec"] = ""


def clear_sample_cb() -> None:
    st.session_state["use_sample"] = False
    st.session_state["skip_pages_spec"] = ""


def queue_ask_cb(question: str) -> None:
    st.session_state["queued_question"] = question
    st.session_state["view"] = "ask"


def clear_chat_cb(dk: str) -> None:
    st.session_state["chats"][dk] = []


def skip_sample_appendix_cb() -> None:
    st.session_state["skip_pages_spec"] = "15-19"


def set_pdf_page_cb(key: str, value: int) -> None:
    st.session_state[key] = value


def ask_and_record(
    *,
    bot: Answerer,
    doc_key: str,
    question: str,
    language: str,
    top_k: int,
    doc_type: str,
    history: list[dict],
    retrying: bool = False,
) -> None:
    if not retrying:
        history.append({"role": "user", "id": uuid.uuid4().hex[:8], "content": question})
    msg_id = uuid.uuid4().hex[:8]
    try:
        answer = bot.ask(question, k=top_k, language=language)
        followups = build_followups(question, doc_type, answer.citations) if not answer.abstained else {}
        history.append(
            {
                "role": "assistant",
                "id": msg_id,
                "question": question,
                "answer": answer,
                "followups": followups,
            }
        )
    except Exception as exc:
        history.append(
            {
                "role": "assistant",
                "id": msg_id,
                "question": question,
                "error": str(exc),
                "followups": {},
            }
        )
    st.session_state["chats"][doc_key] = history


def build_clauses_dataframe(chunks: list) -> pd.DataFrame:
    return pd.DataFrame(
        [
            {
                "Clause": c.clause_id or f"p{c.page_start}",
                "Heading": (c.heading or "Preamble / untitled")[:90],
                "Pages": f"{c.page_start}" if c.page_start == c.page_end else f"{c.page_start}–{c.page_end}",
                "Words": len(c.text.split()),
                "Preview": " ".join(c.text.split())[:140],
                "Inspect": ":material/visibility: Open",
            }
            for c in chunks
        ]
    )


def render_risk_card(
    *,
    item,
    doc_key: str,
    pdf_bytes: bytes,
    total_pages: int,
    chunks: list,
    key_prefix: str,
) -> None:
    v_meta = VERDICT_META.get(item.verdict, VERDICT_META["not_present"])
    clause_id = (item.clause or "").strip().strip("[]") or "—"
    matched = find_chunk_for_clause(chunks, item.clause or "")
    hl_words = extract_keywords(item.title) + extract_keywords(item.summary, limit=4)

    with st.container(border=True, height="stretch"):
        with st.container(horizontal=True, horizontal_alignment="distribute", vertical_alignment="center"):
            st.markdown(f"**{item.title}**")
            st.markdown(v_meta["badge"], width="content")

        st.markdown(
            f"{SEV_BADGE.get(item.severity, '')}  :gray-badge[:material/tag: {clause_id}]"
        )
        st.markdown(item.summary or "_No summary returned for this topic._")
        st.space("stretch")

        with st.container(horizontal=True, gap="small"):
            if matched is not None:
                if st.button(
                    f"Inspect p.{matched.page_start}",
                    icon=":material/visibility:",
                    key=f"{key_prefix}_insp_{item.id}",
                    help="Open clause text and highlighted PDF page",
                ):
                    open_clause_drawer(
                        doc_key=doc_key,
                        pdf_bytes=pdf_bytes,
                        total_pages=total_pages,
                        chunk=matched,
                        highlight_words=hl_words,
                        risk_item=item,
                        on_ask_callback=queue_ask_cb,
                    )
            else:
                st.button(
                    "Clause unavailable",
                    icon=":material/visibility_off:",
                    key=f"{key_prefix}_na_{item.id}",
                    disabled=True,
                )
            st.button(
                "Ask AI",
                icon=":material/forum:",
                type="tertiary",
                key=f"{key_prefix}_ask_{item.id}",
                on_click=queue_ask_cb,
                args=(
                    f"Explain {item.title} (clause [{clause_id}]) in plain language, including limits and exceptions.",
                ),
            )


# ---------------- sidebar ----------------
with st.sidebar:
    st.markdown("#### :material/folder_open: Document")
    uploaded = st.file_uploader(
        "Upload a PDF (public documents only)",
        type=["pdf"],
        key="pdf_uploader",
        help="Digital PDFs only. Do not upload personal or confidential documents on the free Gemini tier.",
    )
    if SAMPLE.exists() and uploaded is None:
        if not st.session_state.get("use_sample"):
            st.button(
                "Try sample health policy",
                icon=":material/bolt:",
                type="primary",
                width="stretch",
                on_click=load_sample_cb,
                key="sb_sample_btn",
            )
        else:
            st.button(
                "Back to home",
                icon=":material/arrow_back:",
                type="secondary",
                width="stretch",
                on_click=clear_sample_cb,
                key="sb_clear_sample",
            )

    st.space("small")
    st.markdown("#### :material/settings: Preferences")
    language = st.segmented_control(
        "Answer language",
        ["English", "Hindi", "Hinglish"],
        default="English",
        required=True,
        key="language",
        width="stretch",
    )

    with st.expander("Indexing & search", icon=":material/tune:"):
        top_k = st.slider(
            "Clauses per answer",
            min_value=2,
            max_value=8,
            value=4,
            key="top_k",
            help="How many top Hybrid RRF clauses are sent to Gemini for grounding.",
        )
        skip_spec = st.text_input(
            "Skip pages",
            placeholder="e.g. 15-19",
            key="skip_pages_spec",
            help="Skip trailing rate tables or annexures before clause splitting.",
        )
        if uploaded is None and st.session_state.get("use_sample"):
            st.button(
                "Skip sample tables (15–19)",
                icon=":material/content_cut:",
                type="tertiary",
                on_click=skip_sample_appendix_cb,
                key="skip_sample_btn",
            )

    st.space("small")
    st.caption(
        ":material/lock: **Privacy:** free Gemini tier — upload public documents only."
    )
    st.caption(":material/gavel: AI-generated review. Not legal advice.")


# ---------------- resolve active document ----------------
if uploaded is not None:
    pdf_bytes = uploaded.getvalue()
    pdf_name = uploaded.name
    st.session_state["use_sample"] = False
elif st.session_state.get("use_sample") and SAMPLE.exists():
    pdf_bytes = SAMPLE.read_bytes()
    pdf_name = SAMPLE.name
else:
    render_welcome_screen(sample_exists=SAMPLE.exists(), on_load_sample=load_sample_cb)
    st.stop()

file_hash = hashlib.md5(pdf_bytes).hexdigest()
if st.session_state.get("active_file_hash") != file_hash:
    st.session_state["active_file_hash"] = file_hash
    if uploaded is not None:
        st.session_state["skip_pages_spec"] = ""
        skip_spec = ""

meta = cached_pdf_meta(file_hash, pdf_bytes)
total_pdf_pages = meta["page_count"]
skip_set = parse_skip_pages(skip_spec, total_pdf_pages)
skip_tuple = tuple(sorted(skip_set))
doc_key = f"{file_hash}_{'-'.join(map(str, skip_tuple))}" if skip_tuple else file_hash

dark = is_dark_theme()

# ---------------- header chrome (renders immediately) ----------------
header_slot = st.container()
kpi_slot = st.container()

with kpi_slot.skeleton(height=104):
    try:
        bot, indexed_pages, word_count, doc_type = build_bot(
            doc_key, pdf_bytes, pdf_name, skip_tuple
        )
    except Exception as exc:
        st.error(f"Could not index PDF: {exc}", icon=":material/error:")
        st.stop()

chunks = bot.retriever.chunks
doc_info = DOC_META.get(doc_type, DOC_META["general"])
sections_list = sorted(
    {(c.clause_id or "preamble").split(".")[0] for c in chunks},
    key=lambda s: (not s.isdigit(), int(s) if s.isdigit() else 0),
)
history: list[dict] = st.session_state["chats"].setdefault(doc_key, [])
saved_risk = st.session_state["risk_reports"].get(doc_key)

# Populate header with document badge & multi-format export popover
with header_slot:
    with st.container(
        horizontal=True,
        horizontal_alignment="distribute",
        vertical_alignment="center",
    ):
        with st.container(gap="xsmall"):
            display_name = Path(pdf_name).stem.replace("_", " ").replace("-", " ")
            st.title(display_name.title() if display_name.islower() else display_name, anchor=False)
            skip_note = f" · {len(skip_set)} skipped" if skip_set else ""
            st.markdown(
                f":{doc_info['badge_color']}-badge[{doc_info['icon']} {doc_info['label']}] "
                f":gray-badge[:material/file_present: {pdf_name}] "
                f":gray[{meta['size_kb']:.0f} KB · {total_pdf_pages} pages{skip_note} · Hybrid RRF]"
            )
        with st.container(horizontal=True, width="content", vertical_alignment="center"):
            with st.popover("Export", icon=":material/download:"):
                st.caption("Download reports for this document")
                if saved_risk is not None:
                    r_score, r_items = saved_risk
                    r_level, _ = risk_level_info(r_score, dark)
                    st.download_button(
                        "Risk report (.md)",
                        risk_report_markdown(pdf_name, r_score, r_level, r_items),
                        file_name="docsy_risk_report.md",
                        mime="text/markdown",
                        icon=":material/description:",
                        width="stretch",
                        key=f"exp_risk_md_{doc_key}",
                    )
                    st.download_button(
                        "Risk report (.json)",
                        risk_report_json(pdf_name, r_score, r_level, r_items),
                        file_name="docsy_risk_report.json",
                        mime="application/json",
                        icon=":material/data_object:",
                        width="stretch",
                        key=f"exp_risk_json_{doc_key}",
                    )
                if history:
                    st.download_button(
                        "Chat transcript (.md)",
                        chat_transcript_markdown(pdf_name, history),
                        file_name="docsy_chat.md",
                        mime="text/markdown",
                        icon=":material/forum:",
                        width="stretch",
                        key=f"exp_chat_md_{doc_key}",
                    )
                clauses_csv = build_clauses_dataframe(chunks).drop(columns=["Inspect"]).to_csv(index=False)
                st.download_button(
                    "Clause index (.csv)",
                    clauses_csv,
                    file_name="docsy_clauses.csv",
                    mime="text/csv",
                    icon=":material/table_chart:",
                    width="stretch",
                    key=f"exp_clauses_csv_{doc_key}",
                )

# ---------------- KPI strip ----------------
with kpi_slot:
    if saved_risk is not None:
        r_score, r_items = saved_risk
        r_level, _ = risk_level_info(r_score, dark)
        risk_val = f"{r_score} / 100"
        risk_delta = r_level
        risk_delta_color = (
            "green" if r_score < 34 else "orange" if r_score < 67 else "red"
        )
        # Note: st.metric delta_color supports "normal" | "inverse" | "off" | "green" | "red" | ...
        if risk_delta_color == "orange":
            risk_delta_color = "off"
    else:
        risk_val = "—"
        risk_delta = "Not scanned yet"
        risk_delta_color = "off"

    n_user_q = sum(1 for m in history if m["role"] == "user")
    n_cited = sum(
        1
        for m in history
        if m["role"] == "assistant" and m.get("answer") and m["answer"].citations
    )
    qa_delta = f"{n_cited} cited" if n_user_q else "Ready"

    with st.grid(4, gap="small"):
        st.metric(
            "Pages indexed",
            f"{indexed_pages}",
            delta=0 if indexed_pages == total_pdf_pages else f"-{len(skip_set)} skipped",
            delta_description=f"of {total_pdf_pages} total" if indexed_pages == total_pdf_pages else "",
            delta_color="off",
            border=True,
            height="stretch",
        )
        st.metric(
            "Clauses indexed",
            f"{len(chunks)}",
            delta=f"{len(sections_list)} sections",
            delta_color="off",
            border=True,
            height="stretch",
            help="Parsed with DocSy's hierarchy-aware clause splitter.",
        )
        st.metric(
            "Risk score",
            risk_val,
            delta=risk_delta,
            delta_color="off" if saved_risk is None else ("normal" if r_score < 34 else "inverse" if r_score >= 67 else "off"),
            border=True,
            height="stretch",
            help="Weighted across 10 consumer risk patterns (0 = lowest risk, 100 = highest risk).",
        )
        st.metric(
            "Questions asked",
            f"{n_user_q}",
            delta=qa_delta,
            delta_color="off",
            border=True,
            height="stretch",
            help=f"{word_count:,} words indexed for BM25 + dense bge-small search.",
        )

# ---------------- top-level view switcher ----------------
view = st.segmented_control(
    "Workspace view",
    VIEW_OPTIONS,
    format_func=lambda v: VIEW_LABELS[v],
    required=True,
    key="view",
    bind="query-params",
    label_visibility="collapsed",
)


# =====================================================================
# VIEW 1: RISK REPORT
# =====================================================================
if view == "risk":
    with st.container(
        horizontal=True,
        horizontal_alignment="distribute",
        vertical_alignment="center",
    ):
        with st.container(gap="xsmall"):
            st.subheader("Consumer risk analysis", anchor=False)
            st.caption(
                "Scans 10 common fine-print traps in one grounded LLM call and links each finding to its PDF page."
            )
        with st.container(horizontal=True, width="content", vertical_alignment="center"):
            with st.popover("Methodology", icon=":material/info:"):
                st.markdown(
                    """
**Weighted score formula (0–100)**
- Severity weights: **High = 3**, **Medium = 2**, **Low = 1**
- Verdict points: **Risky = 1.0**, **Caution = 0.5**, **Safe / Not present = 0.0**
- Each topic retrieves the top 2 clauses via Hybrid RRF before judgement.

:small[Because verdicts come from an LLM, scores can vary slightly between fresh runs; results are cached per document.]
"""
                )
            btn_lbl = "Re-scan risks" if saved_risk is not None else "Analyze risks"
            run_scan = st.button(
                btn_lbl,
                icon=":material/radar:",
                type="primary",
                key="btn_analyze_risks",
            )

    if run_scan:
        with st.skeleton(height=320):
            with st.spinner("Scanning clauses across 10 risk patterns..."):
                try:
                    result = cached_risk(doc_key, bot)
                    st.session_state["risk_reports"][doc_key] = result
                    saved_risk = result
                    st.toast("Risk report ready.", icon=":material/check_circle:")
                except Exception as exc:
                    st.error(f"Risk analysis failed: {exc}", icon=":material/error:")

    if saved_risk is None:
        patterns = load_risk_patterns()
        with st.container(border=True):
            st.markdown("**What DocSy checks when you scan**")
            st.caption(
                "Click **Analyze risks** above to evaluate these 10 patterns against your document."
            )
            with st.grid(2, gap="small"):
                for p in patterns:
                    with st.container(border=True, height="stretch"):
                        with st.container(
                            horizontal=True,
                            horizontal_alignment="distribute",
                            vertical_alignment="center",
                        ):
                            st.markdown(f"**{p['title']}**")
                            st.markdown(SEV_BADGE.get(p["severity"], ""), width="content")
                        st.caption(f"Search focus: *{p['query']}*")
    else:
        score, items = saved_risk
        level, _ = risk_level_info(score, dark)
        counts = {v: sum(1 for i in items if i.verdict == v) for v in VERDICT_META}

        # Executive 3-chart row
        g_col, d_col, b_col = st.columns([1.05, 1.0, 1.35], gap="medium")
        with g_col:
            with st.container(border=True, height="stretch"):
                st.markdown("**Overall risk score**")
                st.caption("0 = favourable · 100 = high risk")
                st.echarts_chart(
                    risk_gauge_spec(score, dark),
                    height=225,
                    key=f"risk_gauge_{doc_key}",
                    alt=f"Overall risk score gauge showing {score} out of 100, rated {level}",
                )
        with d_col:
            with st.container(border=True, height="stretch"):
                st.markdown("**Verdict breakdown**")
                st.caption(f"{len(items)} risk topics evaluated")
                st.echarts_chart(
                    verdict_donut_spec(counts, dark),
                    height=225,
                    key=f"verdict_donut_{doc_key}",
                    alt=(
                        f"Verdict donut: {counts['risky']} risky, {counts['caution']} caution, "
                        f"{counts['safe']} safe, {counts['not_present']} not present"
                    ),
                )
        with b_col:
            with st.container(border=True, height="stretch"):
                st.markdown("**Exposure by severity**")
                st.caption("Verdicts grouped by pattern severity weight")
                st.echarts_chart(
                    severity_stack_spec(items, dark),
                    height=225,
                    key=f"sev_stack_{doc_key}",
                    alt="Horizontal stacked bar chart showing risky, caution, safe, and not present counts for High, Medium, and Low severity topics",
                )

        # Priority red flags
        top_risks = sorted(
            [i for i in items if i.verdict == "risky"],
            key=lambda i: -SEV_WEIGHT.get(i.severity, 0),
        )[:3]
        if top_risks:
            st.markdown("#### :red[:material/priority_high:] Check these first")
            with st.grid(min(len(top_risks), 3), gap="medium"):
                for it in top_risks:
                    render_risk_card(
                        item=it,
                        doc_key=doc_key,
                        pdf_bytes=pdf_bytes,
                        total_pages=total_pdf_pages,
                        chunks=chunks,
                        key_prefix="top",
                    )

        # Filterable full list
        st.markdown("#### All risk findings")
        verdict_opts = ["all", "risky", "caution", "safe", "not_present"]
        verdict_labels = {
            "all": f"All ({len(items)})",
            "risky": f"Risky ({counts['risky']})",
            "caution": f"Caution ({counts['caution']})",
            "safe": f"Safe ({counts['safe']})",
            "not_present": f"Not present ({counts['not_present']})",
        }
        with st.container(horizontal=True, vertical_alignment="center"):
            verdict_filter = st.segmented_control(
                "Filter by verdict",
                verdict_opts,
                default="all",
                required=True,
                format_func=lambda v: verdict_labels[v],
                label_visibility="collapsed",
                key=f"risk_verdict_filter_{doc_key}",
            )
            sev_filter = st.pills(
                "Severity filter",
                ["high", "medium", "low"],
                selection_mode="multi",
                format_func=lambda s: f"{s.capitalize()}",
                label_visibility="collapsed",
                key=f"risk_sev_filter_{doc_key}",
            )
            risk_search = st.text_input(
                "Search risk findings",
                type="search",
                placeholder="Filter by keyword or clause...",
                label_visibility="collapsed",
                key=f"risk_search_{doc_key}",
            )

        filtered = sorted(
            items,
            key=lambda i: (
                VERDICT_META.get(i.verdict, VERDICT_META["not_present"])["order"],
                -SEV_WEIGHT.get(i.severity, 0),
            ),
        )
        if verdict_filter != "all":
            filtered = [i for i in filtered if i.verdict == verdict_filter]
        if sev_filter:
            filtered = [i for i in filtered if i.severity in sev_filter]
        if risk_search.strip():
            needle = risk_search.strip().lower()
            filtered = [
                i
                for i in filtered
                if needle in f"{i.title} {i.summary} {i.clause}".lower()
            ]

        if not filtered:
            st.caption("No findings match those filters.")
        else:
            with st.grid(2, gap="medium"):
                for it in filtered:
                    render_risk_card(
                        item=it,
                        doc_key=doc_key,
                        pdf_bytes=pdf_bytes,
                        total_pages=total_pdf_pages,
                        chunks=chunks,
                        key_prefix="all",
                    )

        st.caption(
            ":material/info: Risk verdicts are LLM-assisted judgement cached per document — not legal advice."
        )


# =====================================================================
# VIEW 2: ASK DOCSY (CHAT)
# =====================================================================
elif view == "ask":
    # Pinned bottom controls created first so follow-up pills sit cleanly above chat_input
    followup_slot = st.bottom.empty()
    typed_prompt = st.chat_input(
        f"Ask anything about {pdf_name}...",
        submit_mode="stop",
        key=f"chat_input_{doc_key}",
    )

    queued = st.session_state.get("queued_question")
    if queued:
        st.session_state["queued_question"] = None

    latest = history[-1] if history else None
    stopped_turn = bool(history) and history[-1]["role"] == "user"
    retrying = bool(st.session_state.pop("retry_last_q", False)) and stopped_turn
    followups: dict[str, str] = (
        latest.get("followups", {}) if latest and latest["role"] == "assistant" else {}
    )

    prompt = typed_prompt or queued or (latest["content"] if retrying and latest else None)

    # Read start-screen suggestion or follow-up pill before drawing pills so they disappear right away
    sugg_map: dict[str, str] = {}
    for grp, qs in doc_info["suggestions"].items():
        for q in qs:
            sugg_map[q] = q
    sugg_key = f"sugg_{doc_key}_{len(history)}"
    if prompt is None and not history and (picked := st.session_state.get(sugg_key)):
        prompt = picked

    if prompt is None and latest and followups:
        fu_key = f"fu_{latest['id']}"
        if picked := st.session_state.get(fu_key):
            prompt = followups[picked]
        else:
            with followup_slot.container():
                st.pills(
                    "Follow-up questions",
                    list(followups.keys()),
                    label_visibility="collapsed",
                    wrap=False,
                    key=fu_key,
                )

    # Header bar when conversation is active
    if history or prompt:
        with st.container(
            horizontal=True,
            horizontal_alignment="distribute",
            vertical_alignment="center",
        ):
            st.caption(
                f"Grounded in **{pdf_name}** · Answering in **{language}** · Top `{top_k}` Hybrid RRF clauses"
            )
            st.button(
                "Clear chat",
                icon=":material/delete_sweep:",
                type="tertiary",
                key=f"clear_chat_{doc_key}",
                on_click=clear_chat_cb,
                args=(doc_key,),
            )

    # Empty chat welcome + tailored suggestion cards
    if not history and prompt is None:
        st.space("medium")
        with st.container(horizontal_alignment="center", gap="xsmall"):
            st.subheader("Ask your document anything", anchor=False, text_alignment="center")
            st.caption(
                f"Every answer is checked against retrieved clauses via Hybrid RRF — responding in **{language}**.",
                text_alignment="center",
            )
        st.space("small")

        with st.container(border=True):
            st.markdown(f"**Suggested questions for this {doc_info['label'].lower()}**")
            st.pills(
                "Starter questions",
                list(sugg_map.keys()),
                label_visibility="collapsed",
                key=sugg_key,
            )
            st.caption(
                ":material/tips_and_updates: Try asking about something *not* in the document (e.g., *\"Is cricket injury covered?\"*) to see DocSy abstain instead of guessing."
            )

    # Render existing conversation
    for idx, msg in enumerate(history):
        if msg["role"] == "user":
            with st.chat_message("user", avatar=":material/person:"):
                st.markdown(msg["content"])
        else:
            with st.chat_message("assistant", avatar=":material/verified_user:"):
                if "error" in msg:
                    st.error(f"LLM error: {msg['error']}", icon=":material/error:")
                    continue
                ans = msg["answer"]
                render_retrieval_trace(ans, expanded=False)

                t_meta = TRUST_META.get(ans.trust, TRUST_META["low"])
                with st.container(
                    horizontal=True,
                    horizontal_alignment="distribute",
                    vertical_alignment="center",
                ):
                    st.markdown(
                        f"{t_meta['badge']}  :small[:gray[Similarity {ans.top_score:.2f}]]"
                    )
                    st.caption(t_meta["caption"], width="content")
                st.progress(t_meta["progress"])

                st.markdown(ans.text)

                if ans.sources:
                    q_words = extract_keywords(msg.get("question", ""))
                    st.caption("Verified source clauses — open to inspect on the actual PDF page:")
                    with st.container(horizontal=True, gap="small"):
                        for s_idx, src in enumerate(ans.sources):
                            cid = src.clause_id or f"p{src.page_start}"
                            btn_label = f"[{cid}] · p.{src.page_start}"
                            if st.button(
                                btn_label,
                                icon=":material/article:",
                                key=f"cite_{msg['id']}_{s_idx}_{cid}",
                                help=src.heading or f"Inspect clause {cid}",
                            ):
                                open_clause_drawer(
                                    doc_key=doc_key,
                                    pdf_bytes=pdf_bytes,
                                    total_pages=total_pdf_pages,
                                    chunk=src,
                                    highlight_words=q_words,
                                    on_ask_callback=queue_ask_cb,
                                )

                    with st.expander("Preview cited excerpts", icon=":material/format_quote:"):
                        for src in ans.sources:
                            cid = src.clause_id or f"p{src.page_start}"
                            head = f" — {src.heading}" if src.heading else ""
                            st.markdown(f"**`[{cid}]`{head}** :gray[(page {src.page_start})]")
                            st.markdown(highlight_markdown(src.text, q_words))

                st.feedback(
                    "thumbs",
                    key=f"fb_{msg['id']}",
                    persist_state="session",
                )

    # Interrupted run recovery
    if stopped_turn and prompt is None:
        with st.chat_message("assistant", avatar=":material/verified_user:"):
            with st.container(horizontal=True, vertical_alignment="center"):
                st.caption("This response was interrupted.")
                st.button(
                    "Try again",
                    icon=":material/refresh:",
                    type="tertiary",
                    key=f"retry_btn_{doc_key}",
                    on_click=lambda: st.session_state.__setitem__("retry_last_q", True),
                )

    # Process new prompt
    if prompt is not None and prompt.strip():
        clean_q = prompt.strip()
        if not retrying:
            with st.chat_message("user", avatar=":material/person:"):
                st.markdown(clean_q)
        with st.chat_message("assistant", avatar=":material/verified_user:"):
            with st.status(":shimmer[Searching clauses with Hybrid RRF and verifying citations...]", type="compact", expanded=True) as status:
                ask_and_record(
                    bot=bot,
                    doc_key=doc_key,
                    question=clean_q,
                    language=language,
                    top_k=top_k,
                    doc_type=doc_type,
                    history=history,
                    retrying=retrying,
                )
                status.update(label="Done", state="complete", expanded=False)
        st.rerun()


# =====================================================================
# VIEW 3: CLAUSES EXPLORER & HYBRID SEARCH LAB
# =====================================================================
elif view == "clauses":
    @st.fragment
    def clauses_workspace() -> None:
        mode = st.segmented_control(
            "Explorer mode",
            ["Browse clauses", "Hybrid search lab (no AI)"],
            default="Browse clauses",
            required=True,
            label_visibility="collapsed",
            key=f"cl_mode_{doc_key}",
        )

        if mode == "Hybrid search lab (no AI)":
            st.markdown("#### Compare retrieval modes live")
            st.caption(
                "Runs instantly on the local index with **zero LLM API calls**. "
                "See why DocSy fuses BM25 keyword search and dense embeddings with RRF."
            )
            with st.container(horizontal=True, vertical_alignment="bottom"):
                lab_q = st.text_input(
                    "Test query",
                    value="Is knee replacement covered?" if doc_type == "health_insurance" else "",
                    placeholder="e.g. waiting period, room rent, refund...",
                    key=f"lab_q_{doc_key}",
                )
                lab_k = st.number_input(
                    "Top k", min_value=3, max_value=10, value=5, key=f"lab_k_{doc_key}"
                )

            if lab_q.strip():
                details, top_cos = bot.retriever.search_detailed(lab_q.strip(), k=int(lab_k))
                vec_only = [c.clause_id or f"p{c.page_start}" for c, _ in bot.retriever.search(lab_q.strip(), k=int(lab_k), mode="vector")]
                bm25_only = [c.clause_id or f"p{c.page_start}" for c, _ in bot.retriever.search(lab_q.strip(), k=int(lab_k), mode="bm25")]
                hyb_only = [d["chunk"].clause_id or f"p{d['chunk'].page_start}" for d in details]

                c_chart, c_tbl = st.columns([1, 1.3], gap="medium")
                with c_chart:
                    with st.container(border=True, height="stretch"):
                        st.markdown(f"**Top cosine similarity: `{top_cos:.3f}`**")
                        st.caption("Hybrid RRF final candidates ranked by dense cosine match")
                        st.echarts_chart(
                            retrieval_scores_spec(details, dark),
                            height=240,
                            key=f"lab_chart_{doc_key}",
                            alt=f"Bar chart of cosine similarity scores for top {len(details)} retrieved clauses",
                        )
                with c_tbl:
                    with st.container(border=True, height="stretch"):
                        st.markdown("**Side-by-side ranking comparison**")
                        st.caption("Compare what each retrieval method ranked #1–#" + str(int(lab_k)))
                        cmp_df = pd.DataFrame(
                            {
                                "Rank": [f"#{i}" for i in range(1, int(lab_k) + 1)],
                                "Vector only": vec_only + ["—"] * (int(lab_k) - len(vec_only)),
                                "BM25 only": bm25_only + ["—"] * (int(lab_k) - len(bm25_only)),
                                "Hybrid (RRF)": hyb_only + ["—"] * (int(lab_k) - len(hyb_only)),
                            }
                        )
                        st.dataframe(
                            cmp_df,
                            hide_index=True,
                            alt="Side-by-side clause rank table comparing Vector only, BM25 only, and Hybrid RRF",
                        )
            return

        # Browse clauses mode
        density_spec = section_density_spec(chunks)
        if density_spec:
            with st.container(border=True):
                st.markdown("**Clause density across pages**")
                st.caption("Number of indexed clauses starting on each page")
                st.echarts_chart(
                    density_spec,
                    height=180,
                    key=f"density_chart_{doc_key}",
                    alt=f"Bar chart of clause counts per page across {total_pdf_pages} pages",
                )

        # Toolbar
        with st.container(horizontal=True, vertical_alignment="bottom"):
            kw = st.text_input(
                "Search clauses",
                type="search",
                live="250ms",
                placeholder="waiting, refund, ambulance...",
                key=f"cl_kw_{doc_key}",
            )
            sec = st.selectbox(
                "Section",
                ["all"] + sections_list,
                key=f"cl_sec_{doc_key}",
            )
            sort_by = st.selectbox(
                "Sort",
                ["Document order", "Longest first", "Shortest first"],
                key=f"cl_sort_{doc_key}",
            )
            display_mode = st.segmented_control(
                "Layout",
                ["Cards", "Table"],
                default="Cards",
                required=True,
                key=f"cl_layout_{doc_key}",
            )

        pool = [
            c
            for c in chunks
            if (sec == "all" or (c.clause_id or "preamble").split(".")[0] == sec)
            and (not kw.strip() or kw.strip().lower() in (c.text + " " + (c.heading or "")).lower())
        ]
        if sort_by == "Longest first":
            pool.sort(key=lambda c: -len(c.text))
        elif sort_by == "Shortest first":
            pool.sort(key=lambda c: len(c.text))

        st.caption(f"Showing **{len(pool)}** of **{len(chunks)}** indexed clauses (instant local search, no AI call)")

        if not pool:
            st.info("No clauses match your filter.", icon=":material/search_off:")
            return

        hl_words = extract_keywords(kw) if kw.strip() else []

        if display_mode == "Table":
            df = build_clauses_dataframe(pool)
            btn_key = f"cl_tbl_btn_{doc_key}"

            def _open_row() -> None:
                click = st.session_state.get(btn_key)
                if click is not None:
                    row_idx = click["row"]
                    if 0 <= row_idx < len(pool):
                        st.session_state[f"pending_drawer_{doc_key}"] = pool[row_idx]

            st.dataframe(
                df,
                hide_index=True,
                column_config={
                    "Clause": st.column_config.TextColumn("Clause", width="small"),
                    "Heading": st.column_config.TextColumn("Heading", width="medium"),
                    "Pages": st.column_config.TextColumn("Pages", width="small"),
                    "Words": st.column_config.NumberColumn("Words", width="small"),
                    "Preview": st.column_config.TextColumn("Preview", width="large"),
                    "Inspect": st.column_config.ButtonColumn(
                        "PDF",
                        type="tertiary",
                        on_click=_open_row,
                        key=btn_key,
                        width="small",
                    ),
                },
                alt="Searchable table of indexed clauses with buttons to inspect each clause on its PDF page",
                key=f"cl_df_{doc_key}",
            )
            pending_chunk = st.session_state.pop(f"pending_drawer_{doc_key}", None)
            if pending_chunk is not None:
                open_clause_drawer(
                    doc_key=doc_key,
                    pdf_bytes=pdf_bytes,
                    total_pages=total_pdf_pages,
                    chunk=pending_chunk,
                    highlight_words=hl_words,
                    on_ask_callback=queue_ask_cb,
                )
        else:
            list_slot = st.container()
            total_pg = max(1, (len(pool) + CLAUSE_PAGE_SIZE - 1) // CLAUSE_PAGE_SIZE)
            cur_pg = 1
            if total_pg > 1:
                with st.container(horizontal_alignment="right"):
                    cur_pg = st.pagination(
                        num_pages=total_pg,
                        key=f"cl_page_{doc_key}",
                    )
            start = (cur_pg - 1) * CLAUSE_PAGE_SIZE
            page_items = pool[start : start + CLAUSE_PAGE_SIZE]
            with list_slot:
                for c in page_items:
                    cid = c.clause_id or "preamble"
                    heading = c.heading or "Untitled / preamble"
                    pg_lbl = f"p.{c.page_start}" if c.page_start == c.page_end else f"p.{c.page_start}–{c.page_end}"
                    with st.container(border=True):
                        with st.container(
                            horizontal=True,
                            horizontal_alignment="distribute",
                            vertical_alignment="center",
                        ):
                            st.markdown(
                                f":blue-badge[`{cid}`]  **{heading}**  :gray-badge[{pg_lbl}]  :gray[{len(c.text.split())} words]"
                            )
                            if st.button(
                                "Inspect PDF",
                                icon=":material/visibility:",
                                type="tertiary",
                                key=f"cl_insp_{doc_key}_{c.chunk_id}",
                            ):
                                open_clause_drawer(
                                    doc_key=doc_key,
                                    pdf_bytes=pdf_bytes,
                                    total_pages=total_pdf_pages,
                                    chunk=c,
                                    highlight_words=hl_words,
                                    on_ask_callback=queue_ask_cb,
                                )
                        preview_raw = c.text[:420] + ("…" if len(c.text) > 420 else "")
                        st.markdown(highlight_markdown(preview_raw, hl_words))

    clauses_workspace()


# =====================================================================
# VIEW 4: FULL PDF PAGE VIEWER
# =====================================================================
elif view == "pdf":
    @st.fragment
    def pdf_viewer_workspace() -> None:
        pg_key = f"pdf_pg_{doc_key}"
        hl_key = f"pdf_hl_{doc_key}"
        st.session_state.setdefault(pg_key, 1)
        st.session_state.setdefault(hl_key, "")

        with st.container(horizontal=True, vertical_alignment="bottom"):
            with st.container(horizontal=True, width="content", gap="xsmall", vertical_alignment="bottom"):
                st.button(
                    "",
                    icon=":material/chevron_left:",
                    disabled=st.session_state[pg_key] <= 1,
                    key=f"pdf_prev_{doc_key}",
                    help="Previous page",
                    on_click=set_pdf_page_cb,
                    args=(pg_key, max(1, st.session_state[pg_key] - 1)),
                )
                page_no = st.number_input(
                    "Page",
                    min_value=1,
                    max_value=total_pdf_pages,
                    step=1,
                    key=pg_key,
                )
                st.button(
                    "",
                    icon=":material/chevron_right:",
                    disabled=st.session_state[pg_key] >= total_pdf_pages,
                    key=f"pdf_next_{doc_key}",
                    help="Next page",
                    on_click=set_pdf_page_cb,
                    args=(pg_key, min(total_pdf_pages, st.session_state[pg_key] + 1)),
                )
            hl_query = st.text_input(
                "Highlight on page",
                type="search",
                live="300ms",
                placeholder="e.g. waiting period, 48 months...",
                key=hl_key,
            )
            zoom_lbl = st.segmented_control(
                "Zoom",
                ["Standard", "Sharp", "Close-up"],
                default="Standard",
                required=True,
                key=f"pdf_zoom_{doc_key}",
            )

        zoom_val = {"Standard": 1.5, "Sharp": 2.0, "Close-up": 2.5}[zoom_lbl]
        hl_terms = tuple(extract_keywords(hl_query, limit=6)) if hl_query.strip() else ()

        pdf_col, side_col = st.columns([1.65, 1], gap="medium")
        with pdf_col:
            with st.container(border=True):
                if int(page_no) in skip_set:
                    st.caption(":orange-badge[:material/content_cut: Skipped from clause index]")
                with st.skeleton(height=620):
                    png = cached_page_png(doc_key, pdf_bytes, int(page_no), hl_terms, zoom=zoom_val)
                    st.image(
                        png,
                        caption=f"{pdf_name} — page {int(page_no)} of {total_pdf_pages}",
                        alt=f"Rendered page {int(page_no)} of {pdf_name}"
                        + (f" highlighting {', '.join(hl_terms)}" if hl_terms else ""),
                        width="stretch",
                    )

        with side_col:
            page_chunks = [c for c in chunks if c.page_start <= int(page_no) <= c.page_end]
            with st.container(border=True):
                st.markdown(f"**Clauses on page {int(page_no)}** ({len(page_chunks)})")
                if not page_chunks:
                    st.caption(
                        "No indexed clauses on this page (cover page, table, or skipped)."
                    )
                else:
                    for c in page_chunks:
                        cid = c.clause_id or "preamble"
                        head = c.heading or "Untitled"
                        with st.container(border=True):
                            st.markdown(f":blue-badge[`{cid}`] **{head}**")
                            st.caption(" ".join(c.text.split())[:130] + "…")
                            with st.container(horizontal=True, gap="xsmall"):
                                if st.button(
                                    "Inspect",
                                    icon=":material/visibility:",
                                    type="tertiary",
                                    key=f"pv_insp_{doc_key}_{c.chunk_id}_{page_no}",
                                ):
                                    open_clause_drawer(
                                        doc_key=doc_key,
                                        pdf_bytes=pdf_bytes,
                                        total_pages=total_pdf_pages,
                                        chunk=c,
                                        highlight_words=list(hl_terms),
                                        on_ask_callback=queue_ask_cb,
                                    )
                                st.button(
                                    "Ask AI",
                                    icon=":material/forum:",
                                    type="tertiary",
                                    key=f"pv_ask_{doc_key}_{c.chunk_id}_{page_no}",
                                    on_click=queue_ask_cb,
                                    args=(f"Summarize clause [{cid}] ({head}) in plain language.",),
                                )

            if saved_risk is not None:
                _, r_items = saved_risk
                on_page_risks = []
                for it in r_items:
                    mc = find_chunk_for_clause(chunks, it.clause or "")
                    if mc is not None and mc.page_start <= int(page_no) <= mc.page_end:
                        on_page_risks.append(it)
                if on_page_risks:
                    with st.container(border=True):
                        st.markdown(f"**Risk flags on page {int(page_no)}**")
                        for it in on_page_risks:
                            vm = VERDICT_META.get(it.verdict, VERDICT_META["not_present"])
                            st.markdown(f"{vm['badge']} **{it.title}**")
                            st.caption(it.summary)

    pdf_viewer_workspace()
