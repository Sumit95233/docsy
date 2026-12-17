from pathlib import Path

import pytest

from docsy.ingestion.loader import load_pdf

SAMPLE = Path("data/samples/health_insurance_policy.pdf")


def test_missing_file_raises():
    with pytest.raises(FileNotFoundError):
        load_pdf("data/samples/does_not_exist.pdf")


@pytest.mark.skipif(not SAMPLE.exists(), reason="sample pdf not present")
def test_pages_have_numbers_and_text():
    pages = load_pdf(SAMPLE)
    assert len(pages) == 19
    assert pages[0].page_no == 1
    assert all(p.text for p in pages[:13])


@pytest.mark.skipif(not SAMPLE.exists(), reason="sample pdf not present")
def test_skip_pages_removes_them():
    pages = load_pdf(SAMPLE, skip_pages={15, 16, 17, 18, 19})
    assert len(pages) == 14
    assert max(p.page_no for p in pages) == 14


@pytest.mark.skipif(not SAMPLE.exists(), reason="sample pdf not present")
def test_repeated_headers_are_stripped():
    pages = load_pdf(SAMPLE, skip_pages={15, 16, 17, 18, 19})
    joined = "\n".join(p.text for p in pages)
    assert "Corporate Identity Number" not in joined
    assert "P a g e" not in joined