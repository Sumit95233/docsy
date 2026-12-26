from docsy.facts import compare_documents, extract_key_facts
from docsy.ingestion.schema import Chunk


def test_extract_key_facts():
    chunks = [
        Chunk(
            "pol",
            "pol::0",
            "Pre-existing diseases have a waiting period of 48 months. Room rent capped at 1% of sum insured. Ambulance up to Rs. 2,500.",
            2,
            2,
            "2.1",
            "Limits",
        ),
        Chunk(
            "pol",
            "pol::1",
            "Free look period of 15 days from receipt of policy.",
            7,
            7,
            "7.1",
            "Free look",
        ),
    ]
    facts = extract_key_facts(chunks)
    dur_vals = [d["value"].lower() for d in facts["durations"]]
    assert "48 months" in dur_vals
    assert "15 days" in dur_vals
    assert any(p["value"] == "1%" for p in facts["percentages"])
    assert any("2,500" in a["value"] for a in facts["amounts"])
    topic_ids = {t["id"] for t in facts["topics"]}
    assert {"waiting_period", "pre_existing", "room_rent", "ambulance", "free_look"}.issubset(topic_ids)


def test_compare_documents():
    a = [
        Chunk("a", "a::0", "Room rent capped at 1% of sum insured. Waiting period 48 months.", 1, 1, "1", "Limits"),
        Chunk("a", "a::1", "Maternity covered up to Rs. 50,000.", 2, 2, "2", "Maternity"),
    ]
    b = [
        Chunk("b", "b::0", "Waiting period 24 months. Co-payment of 20% applies.", 1, 1, "1", "Waiting"),
    ]
    res = compare_documents("Plan A.pdf", a, 2, "Plan B.pdf", b, 1)
    by_id = {row["id"]: row for row in res["matrix"]}
    assert by_id["waiting_period"]["status"] == "both"
    assert by_id["room_rent"]["status"] == "only_a"
    assert by_id["sublimit"]["status"] == "only_a"
    assert by_id["maternity"]["status"] == "only_a"
    assert by_id["copay"]["status"] == "only_b"
    assert "pre_existing" not in by_id  # 'ped' must not match inside 'capped'
    assert res["summary"]["both"] == 1
    assert res["summary"]["only_a"] == 3
    assert res["summary"]["only_b"] == 1
