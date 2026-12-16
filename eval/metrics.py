def recall_at_k(ranked, gold, k=5):
    """Fraction of gold clauses found in the top-k."""
    if not gold:
        return 0.0
    return len(set(ranked[:k]) & set(gold)) / len(gold)


def hit_at_k(ranked, gold, k=5):
    """1 if at least one gold clause is in the top-k."""
    return 1.0 if set(ranked[:k]) & set(gold) else 0.0


def reciprocal_rank(ranked, gold):
    for i, cid in enumerate(ranked, start=1):
        if cid in gold:
            return 1.0 / i
    return 0.0