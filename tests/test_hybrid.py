from docsy.retrieval.bm25 import BM25Index
from docsy.retrieval.hybrid import rrf


def test_rrf_rewards_agreement():
    fused = rrf([[1, 2, 3], [3, 1, 4]])
    assert fused[0][0] == 1          # ranked high in both lists
    assert {i for i, _ in fused} == {1, 2, 3, 4}


def test_bm25_finds_exact_term():
    idx = BM25Index(
        [
            "room rent limit 1% of sum insured",
            "free look period 15 days",
            "waiting period for cataract 24 months",
            "cancellation refund of premium",
            "road ambulance cover up to Rs 2500",
        ]
    )
    assert idx.search("free look", k=1)[0][0] == 1
    assert idx.search("ambulance", k=1)[0][0] == 4