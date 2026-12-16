from docsy.generation.answerer import extract_citations
from docsy.generation.confidence import trust_level


def test_trust_levels():
    assert trust_level(0.80) == "high"
    assert trust_level(0.60) == "medium"
    assert trust_level(0.20) == "low"


def test_invented_citations_are_dropped():
    text = "Waiting is 48 months [9.A.2]. Also see [99.Z.9]."
    assert extract_citations(text, {"9.A.2", "8.A.1.2"}) == ["9.A.2"]


def test_multiple_ids_in_one_bracket():
    text = "24 months [9.A.2, 9.A.2.vi (Table A)] and [8.A.1.2]."
    assert extract_citations(text, {"9.A.2", "8.A.1.2"}) == ["9.A.2", "8.A.1.2"]