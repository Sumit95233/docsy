HIGH = 0.72
LOW = 0.50  # below this we abstain without calling the LLM


def trust_level(top_score: float, high: float = HIGH, low: float = LOW) -> str:
    if top_score >= high:
        return "high"
    if top_score >= low:
        return "medium"
    return "low"


BADGE = {"high": "🟢 High", "medium": "🟡 Medium", "low": "🔴 No evidence"}