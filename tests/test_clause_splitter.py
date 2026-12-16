from docsy.ingestion.clause_splitter import match_heading, split_into_clauses
from docsy.ingestion.fixed_chunker import fixed_chunks
from docsy.ingestion.schema import Page

SAMPLE = """Policy Schedule
1. Definitions
Hospital means an institution.
2. Waiting Period
2.1 Initial waiting period of 30 days.
2.2 Pre-existing diseases are covered after 48 months."""


def test_heading_detection():
    assert match_heading("2.1 Initial waiting period") == ("number", "2.1", "Initial waiting period")
    assert match_heading("Clause 14.2: Termination") == ("number", "14.2", "Termination")
    assert match_heading("A. Base Cover") == ("letter", "A", "Base Cover")
    assert match_heading("ii. Room rent is capped") is None
    assert match_heading("The sum insured is 500000") is None


def test_nested_numbering_and_preamble():
    chunks = split_into_clauses([Page("doc", 1, SAMPLE)])
    assert [c.clause_id for c in chunks] == [None, "1", "2", "2.1", "2.2"]


def test_clause_text_not_cut():
    chunks = split_into_clauses([Page("doc", 1, SAMPLE)])
    c = next(c for c in chunks if c.clause_id == "2.2")
    assert "48 months" in c.text


def test_clause_spanning_pages():
    pages = [
        Page("doc", 1, "5. Exclusions\nWar and nuclear risk"),
        Page("doc", 2, "are not covered.\n6. Claims\nIntimate within 24 hours."),
    ]
    chunks = split_into_clauses(pages)
    excl = chunks[0]
    assert (excl.page_start, excl.page_end) == (1, 2)
    assert "not covered" in excl.text


def test_fixed_chunker_overlap():
    pages = [Page("doc", 1, " ".join(f"w{i}" for i in range(100)))]
    chunks = fixed_chunks(pages, size=40, overlap=10)
    assert len(chunks) == 3


def test_item_ten_is_not_a_new_section():
    text = "\n".join(
        ["9. Exclusions", "B. Permanent"]
        + [f"{n}. Item {n}" for n in range(4, 12)]
    )
    chunks = split_into_clauses([Page("doc", 1, text)])
    ids = [c.clause_id for c in chunks]
    assert "9.B.10" in ids and "10" not in ids


def test_plain_numbers_are_not_headings():
    assert match_heading("2 Lakhs, 3 Lakhs, 5 Lakhs") is None
    assert match_heading("30 Days subject to max of 10% of SI") is None
    assert match_heading("9. What Policy Does Not Cover") == (
        "number", "9", "What Policy Does Not Cover"
    )

def test_heading_can_start_with_digit():
    assert match_heading("3. 30-Day Waiting Period (Code – Excl03)") == (
        "number", "3", "30-Day Waiting Period (Code – Excl03)"
    )