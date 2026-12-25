from pathlib import Path
from unittest.mock import patch

import numpy as np
from streamlit.testing.v1 import AppTest

from docsy.generation.answerer import _parse_citations
from docsy.ingestion.schema import Chunk
from docsy.pdf_viewer import detect_doc_type, get_pdf_meta, parse_skip_pages, render_page_png
from docsy.ui.charts import (
    benchmark_ablation_spec,
    risk_gauge_spec,
    section_density_spec,
    severity_stack_spec,
    verdict_donut_spec,
)
from docsy.ui.theme_data import (
    extract_keywords,
    find_chunk_for_clause,
    highlight_markdown,
    risk_report_json,
    risk_report_markdown,
)


def test_parse_skip_pages():
    assert parse_skip_pages("15-19, 2", 19) == {2, 15, 16, 17, 18, 19}
    assert parse_skip_pages("20-25, abc, 19-18", 19) == {18, 19}
    assert parse_skip_pages("", 10) == set()


def test_detect_doc_type():
    assert detect_doc_type("sum insured hospitalization waiting period claim policy") == "health_insurance"
    assert detect_doc_type("tenant landlord security deposit lease rent premises") == "rental_lease"
    assert detect_doc_type("borrower lender EMI interest rate prepayment loan") == "loan_credit"
    assert detect_doc_type("hello world generic agreement") == "general"


def test_highlight_markdown_escapes_and_highlights():
    out = highlight_markdown("See [9.A.2]: waiting period is *48* months.", ["waiting", "48"])
    assert r"\[9.A.2\]" in out
    assert ":yellow-background[**waiting**]" in out
    assert ":yellow-background[**48**]" in out
    assert r"\*48\*" not in out  # 48 matched cleanly without broken markdown


def test_parse_citations_tracks_dropped():
    valid, dropped = _parse_citations(
        "Wait is 48 months [9.A.2] and see [99.Z.9].",
        {"9.A.2", "8.A.1.2"},
    )
    assert valid == ["9.A.2"]
    assert dropped == ["99.Z.9"]


def test_find_chunk_for_clause_prefix_fallback():
    c1 = Chunk("doc", "doc::0", "Room rent cap", 2, 2, "2.1", "Room rent")
    c2 = Chunk("doc", "doc::1", "Joint replacement", 9, 9, "9.A.2", "Specific illness")
    assert find_chunk_for_clause([c1, c2], "9.A.2.vi") is c2
    assert find_chunk_for_clause([c1, c2], "[2.1]") is c1
    assert find_chunk_for_clause([c1, c2], "99.Z.9") is None


def test_chart_specs_build_cleanly():
    from docsy.risk.analyzer import RiskItem

    items = [
        RiskItem("a", "Waiting", "high", "risky", "48 months", "9.A.2"),
        RiskItem("b", "Renewal", "low", "safe", "Lifelong", "14"),
    ]
    assert risk_gauge_spec(62, True)["series"][0]["data"][0]["value"] == 62
    assert len(verdict_donut_spec({"risky": 1, "safe": 1}, False)["series"][0]["data"]) == 2
    assert "dataset" in severity_stack_spec(items, True)
    assert "dataset" in benchmark_ablation_spec()
    c = Chunk("doc", "doc::0", "text", 1, 1, "1", "Intro")
    assert "dataset" in section_density_spec([c])


def test_exports_and_keywords():
    from docsy.risk.analyzer import RiskItem

    items = [RiskItem("a", "Room rent", "high", "risky", "1% SI cap", "2.1")]
    md = risk_report_markdown("policy.pdf", 65, "Medium risk", items)
    js = risk_report_json("policy.pdf", 65, "Medium risk", items)
    assert "Room rent" in md and "65/100" in md
    assert '"risk_score": 65' in js
    assert "knee" in extract_keywords("Is knee replacement covered?")


def test_pdf_meta_and_render_sample():
    sample = Path("data/samples/health_insurance_policy.pdf")
    if not sample.exists():
        return
    data = sample.read_bytes()
    meta = get_pdf_meta(data)
    assert meta["page_count"] == 19
    png = render_page_png(data, 1, highlight_terms=("policy",), zoom=0.8)
    assert png.startswith(b"\x89PNG")


APP_PATH = Path(__file__).resolve().parents[1] / "app.py"


def test_app_welcome_screen_renders():
    at = AppTest.from_file(APP_PATH, default_timeout=20).run()
    assert not at.exception
    assert any("Know before you sign" in t.value for t in at.title)
    assert len(at.echarts_chart) == 1


class _DummyEmbedder:
    def embed_passages(self, texts: list[str]) -> np.ndarray:
        rng = np.random.default_rng(42)
        vecs = rng.normal(size=(len(texts), 8)).astype(np.float32)
        vecs /= np.linalg.norm(vecs, axis=1, keepdims=True)
        return vecs

    def embed_query(self, query: str) -> np.ndarray:
        rng = np.random.default_rng(len(query))
        vec = rng.normal(size=8).astype(np.float32)
        vec /= np.linalg.norm(vec)
        return vec


def test_app_sample_flow_all_views():
    from docsy.risk.analyzer import RiskItem

    fake_risk = (
        62,
        [
            RiskItem("waiting_period", "Waiting periods", "high", "risky", "48 months for PED.", "9.A.2"),
            RiskItem("room_rent_cap", "Room rent cap", "high", "caution", "1% SI limit per day.", "2.1"),
            RiskItem("renewal", "Renewal grace", "low", "safe", "30 days grace period.", "14"),
        ],
    )
    fake_answer_json = "Pre-existing diseases have a 48-month waiting period [9.A.2]."

    with (
        patch("docsy.retrieval.embedder.Embedder", _DummyEmbedder),
        patch("docsy.risk.analyzer.analyze", return_value=fake_risk),
        patch("docsy.generation.llm_client.LLMClient.generate", return_value=fake_answer_json),
    ):
        at = AppTest.from_file(APP_PATH, default_timeout=25).run()
        assert not at.exception
        at.button(key="hero_sample_btn").click().run(timeout=25)
        assert not at.exception
        assert len(at.metric) == 4

        # Run mocked risk scan and verify executive charts render
        at.button(key="btn_analyze_risks").click().run(timeout=25)
        assert not at.exception
        assert len(at.echarts_chart) == 3

        # Switch across every workspace view
        at.segmented_control(key="view").set_value("ask").run(timeout=25)
        assert not at.exception

        # Ask a question through chat input
        at.chat_input[0].set_value("What is the waiting period?").run(timeout=25)
        assert not at.exception
        assert len(at.chat_message) >= 2

        # Clauses view + Hybrid search lab
        at.segmented_control(key="view").set_value("clauses").run(timeout=25)
        assert not at.exception
        assert len(at.echarts_chart) >= 1

        # PDF viewer view
        at.segmented_control(key="view").set_value("pdf").run(timeout=25)
        assert not at.exception
        assert len(at.get("image")) >= 1
