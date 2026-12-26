"""Deterministic extraction of key numbers, deadlines, and side-by-side document comparison."""

from __future__ import annotations

import re
from typing import Any

from .ingestion.schema import Chunk

DURATION_RE = re.compile(
    r"\b(\d{1,3}(?:\.\d+)?)\s*(day|days|month|months|year|years|hour|hours|week|weeks)\b",
    re.IGNORECASE,
)
PERCENT_RE = re.compile(r"\b(\d{1,3}(?:\.\d+)?)\s*%")
AMOUNT_RE = re.compile(
    r"(?:(?:Rs\.?|INR|₹|\$|USD)\s*\d[\d,]*(?:\.\d+)?(?:\s*(?:lakh|lakhs|lac|crore|crores|k|million))?|"
    r"\b\d[\d,]*(?:\.\d+)?\s*(?:lakh|lakhs|lac|crore|crores)\b)",
    re.IGNORECASE,
)

COMPARE_TOPICS: list[tuple[str, str, tuple[str, ...]]] = [
    ("waiting_period", "Waiting periods", ("waiting period", "30-day", "24 months", "48 months", "36 months")),
    ("pre_existing", "Pre-existing diseases", ("pre-existing", "pre existing", "ped")),
    ("room_rent", "Room rent / ICU cap", ("room rent", "icu", "proportionate deduction")),
    ("copay", "Co-payment", ("co-payment", "copayment", "co-pay", "copay")),
    ("deductible", "Deductible", ("deductible", "excess")),
    ("sublimit", "Sub-limits / caps", ("sub-limit", "sublimit", "maximum limit", "capped at")),
    ("maternity", "Maternity cover", ("maternity", "pregnancy", "newborn")),
    ("ambulance", "Ambulance cover", ("ambulance",)),
    ("cataract", "Cataract limit", ("cataract",)),
    ("free_look", "Free-look / cooling off", ("free look", "free-look", "cooling off", "cooling-off")),
    ("cancellation", "Cancellation & refund", ("cancellation", "cancel", "refund of premium")),
    ("grace_period", "Renewal & grace period", ("grace period", "renewal", "renew")),
    ("claim_deadline", "Claim / notice deadline", ("intimation", "submission of claim", "notice period", "notify")),
    ("exclusions", "Permanent exclusions", ("permanent exclusion", "not covered", "excluded")),
    ("deposit_penalty", "Deposit / late fees", ("security deposit", "late fee", "penalty", "foreclosure", "prepayment")),
    ("interest", "Interest / loading", ("interest rate", "risk loading", "loading on premium")),
]


def _snippet_around(text: str, start: int, end: int, radius: int = 55) -> str:
    lo = max(0, start - radius)
    hi = min(len(text), end + radius)
    raw = " ".join(text[lo:hi].split())
    prefix = "…" if lo > 0 else ""
    suffix = "…" if hi < len(text) else ""
    return f"{prefix}{raw}{suffix}"


def _extract_matches(
    chunks: list[Chunk],
    pattern: re.Pattern[str],
    limit: int = 12,
) -> list[dict[str, Any]]:
    results: list[dict[str, Any]] = []
    seen: set[tuple[str, str]] = set()
    for c in chunks:
        label = c.clause_id or f"p{c.page_start}"
        for m in pattern.finditer(c.text):
            val = " ".join(m.group(0).split())
            key = (val.lower(), label)
            if key in seen:
                continue
            seen.add(key)
            results.append(
                {
                    "value": val,
                    "clause": label,
                    "page": c.page_start,
                    "heading": c.heading or "",
                    "snippet": _snippet_around(c.text, m.start(), m.end()),
                }
            )
            if len(results) >= limit:
                return results
    return results


def _matches_any_term(text: str, terms: tuple[str, ...]) -> bool:
    for term in terms:
        if re.search(rf"(?<![a-z0-9]){re.escape(term)}(?![a-z0-9])", text, re.IGNORECASE):
            return True
    return False


def extract_key_facts(chunks: list[Chunk]) -> dict[str, Any]:
    """Deterministically pull durations, percentages, amounts, and topic signals."""
    durations = _extract_matches(chunks, DURATION_RE, limit=14)
    percentages = _extract_matches(chunks, PERCENT_RE, limit=12)
    amounts = _extract_matches(chunks, AMOUNT_RE, limit=12)

    topic_hits: list[dict[str, Any]] = []
    for tid, title, terms in COMPARE_TOPICS:
        matched_chunks = [c for c in chunks if _matches_any_term(c.text, terms)]
        if matched_chunks:
            first = matched_chunks[0]
            topic_hits.append(
                {
                    "id": tid,
                    "title": title,
                    "count": len(matched_chunks),
                    "first_clause": first.clause_id or f"p{first.page_start}",
                    "first_page": first.page_start,
                }
            )

    return {
        "durations": durations,
        "percentages": percentages,
        "amounts": amounts,
        "topics": topic_hits,
    }


def _topic_summary_for_doc(chunks: list[Chunk], terms: tuple[str, ...]) -> dict[str, Any]:
    hits = [c for c in chunks if _matches_any_term(c.text, terms)]
    if not hits:
        return {"present": False, "count": 0, "clause": None, "page": None, "numbers": [], "snippet": ""}
    first = hits[0]
    joined = " ".join(c.text for c in hits[:3])
    nums: list[str] = []
    for pat in (DURATION_RE, PERCENT_RE, AMOUNT_RE):
        for m in pat.finditer(joined):
            val = " ".join(m.group(0).split())
            if val not in nums:
                nums.append(val)
            if len(nums) >= 4:
                break
        if len(nums) >= 4:
            break
    # Pick concise snippet around first matching term
    low = first.text.lower()
    idx = min((low.find(t) for t in terms if low.find(t) >= 0), default=0)
    snippet = _snippet_around(first.text, idx, idx + 20, radius=65)
    return {
        "present": True,
        "count": len(hits),
        "clause": first.clause_id or f"p{first.page_start}",
        "page": first.page_start,
        "numbers": nums,
        "snippet": snippet,
    }


def compare_documents(
    name_a: str,
    chunks_a: list[Chunk],
    pages_a: int,
    name_b: str,
    chunks_b: list[Chunk],
    pages_b: int,
) -> dict[str, Any]:
    """Compare two indexed documents across 16 key contract & policy topics (zero LLM cost)."""
    words_a = sum(len(c.text.split()) for c in chunks_a)
    words_b = sum(len(c.text.split()) for c in chunks_b)

    matrix: list[dict[str, Any]] = []
    both = only_a = only_b = 0
    for tid, title, terms in COMPARE_TOPICS:
        a = _topic_summary_for_doc(chunks_a, terms)
        b = _topic_summary_for_doc(chunks_b, terms)
        if not a["present"] and not b["present"]:
            continue
        if a["present"] and b["present"]:
            status = "both"
            both += 1
        elif a["present"]:
            status = "only_a"
            only_a += 1
        else:
            status = "only_b"
            only_b += 1
        matrix.append(
            {
                "id": tid,
                "title": title,
                "status": status,
                "doc_a": a,
                "doc_b": b,
            }
        )

    return {
        "doc_a": {"filename": name_a, "pages": pages_a, "clauses": len(chunks_a), "words": words_a},
        "doc_b": {"filename": name_b, "pages": pages_b, "clauses": len(chunks_b), "words": words_b},
        "summary": {"both": both, "only_a": only_a, "only_b": only_b, "total_compared": len(matrix)},
        "matrix": matrix,
    }
