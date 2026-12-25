import json
import re
from datetime import datetime

STOP_WORDS = {
    "the", "is", "are", "was", "were", "a", "an", "of", "to", "and", "or", "for",
    "in", "on", "at", "my", "me", "i", "can", "could", "what", "when", "where",
    "who", "why", "does", "do", "did", "how", "will", "would", "if", "this",
    "that", "with", "about", "there", "have", "has", "any", "it",
}

DOC_META = {
    "health_insurance": {
        "label": "Health policy",
        "icon": ":material/health_and_safety:",
        "badge_color": "blue",
        "suggestions": {
            "Coverage": [
                "Is knee replacement covered?",
                "Is maternity covered?",
                "Is road ambulance covered?",
            ],
            "Costs": [
                "What is the room rent limit?",
                "Is there any co-payment clause?",
                "Can I cancel and get a refund?",
            ],
            "Exclusions": [
                "Is cricket injury covered?",
                "Is dental treatment covered?",
                "What are the waiting periods?",
            ],
        },
    },
    "rental_lease": {
        "label": "Rental lease",
        "icon": ":material/home:",
        "badge_color": "violet",
        "suggestions": {
            "Payments": [
                "What is the security deposit refund timeline?",
                "When can rent be increased?",
                "What penalties apply to late rent?",
            ],
            "Notice & exit": [
                "What is the lock-in period?",
                "How much notice is required to vacate?",
                "Can the landlord terminate early?",
            ],
            "Rules": [
                "Who pays for major repairs?",
                "Is subletting allowed?",
                "Are pets permitted?",
            ],
        },
    },
    "loan_credit": {
        "label": "Loan agreement",
        "icon": ":material/account_balance:",
        "badge_color": "orange",
        "suggestions": {
            "Rates & fees": [
                "Is the interest rate fixed or floating?",
                "Are there prepayment or foreclosure charges?",
                "What late payment fees apply?",
            ],
            "Default & risk": [
                "What counts as an event of default?",
                "Can the lender recall the loan early?",
                "What collateral or guarantee is required?",
            ],
            "Terms": [
                "What is the cooling-off or cancellation rule?",
                "How is the EMI due date set?",
            ],
        },
    },
    "general": {
        "label": "Contract / policy",
        "icon": ":material/description:",
        "badge_color": "gray",
        "suggestions": {
            "Key terms": [
                "What are the key obligations and limits?",
                "What is the term and renewal policy?",
            ],
            "Costs & exit": [
                "Can I cancel and get a refund?",
                "Are there any penalties or late fees?",
            ],
            "Risks": [
                "What are the major exclusions?",
                "What happens in case of a dispute?",
            ],
        },
    },
}

VERDICT_META = {
    "risky": {
        "label": "Risky",
        "icon": ":material/error:",
        "badge": ":red-badge[:material/error: Risky]",
        "color_light": "#BE123C",
        "color_dark": "#FB7185",
        "order": 0,
    },
    "caution": {
        "label": "Caution",
        "icon": ":material/warning:",
        "badge": ":orange-badge[:material/warning: Caution]",
        "color_light": "#B45309",
        "color_dark": "#FBBF24",
        "order": 1,
    },
    "safe": {
        "label": "Safe",
        "icon": ":material/check_circle:",
        "badge": ":green-badge[:material/check_circle: Safe]",
        "color_light": "#15803D",
        "color_dark": "#34D399",
        "order": 2,
    },
    "not_present": {
        "label": "Not present",
        "icon": ":material/remove_circle_outline:",
        "badge": ":gray-badge[Not present]",
        "color_light": "#64748B",
        "color_dark": "#94A3B8",
        "order": 3,
    },
}

SEV_WEIGHT = {"high": 3, "medium": 2, "low": 1}
SEV_BADGE = {
    "high": ":red-badge[High severity]",
    "medium": ":orange-badge[Medium severity]",
    "low": ":blue-badge[Low severity]",
}

TRUST_META = {
    "high": {
        "label": "High confidence",
        "badge": ":green-badge[:material/verified: High confidence]",
        "progress": 96,
        "caption": "Strong semantic match with verified clause citations.",
    },
    "medium": {
        "label": "Medium confidence",
        "badge": ":orange-badge[:material/info: Medium confidence]",
        "progress": 62,
        "caption": "Moderate match — check the cited clause before relying on it.",
    },
    "low": {
        "label": "No evidence",
        "badge": ":red-badge[:material/block: No evidence]",
        "progress": 18,
        "caption": "Insufficient evidence in the document; Docsy abstained rather than guessing.",
    },
}


def extract_keywords(text: str, limit: int = 8) -> list[str]:
    """Pull meaningful search tokens (3+ chars, numbers allowed) for highlighting."""
    seen: list[str] = []
    for w in re.findall(r"[a-zA-Z0-9]{3,}", text.lower()):
        if w not in STOP_WORDS and w not in seen:
            seen.append(w)
            if len(seen) >= limit:
                break
    return seen


def escape_markdown(text: str) -> str:
    """Escape characters that could trigger accidental Streamlit markdown formatting."""
    return re.sub(r"([\\`*_\[\]$~<>])", r"\\\1", text)


def highlight_markdown(text: str, words: list[str]) -> str:
    """Highlight keywords using theme-safe native Streamlit markdown backgrounds."""
    safe = escape_markdown(text)
    clean_words = sorted({w.strip() for w in words if len(w.strip()) >= 2}, key=len, reverse=True)
    if clean_words:
        pattern = re.compile(
            "(" + "|".join(re.escape(escape_markdown(w)) for w in clean_words) + ")",
            re.IGNORECASE,
        )
        safe = pattern.sub(lambda m: f":yellow-background[**{m.group(1)}**]", safe)
    # Preserve original line breaks cleanly in Streamlit markdown.
    lines = [ln for ln in safe.splitlines()]
    return "  \n".join(lines)


def risk_level_info(score: int, is_dark: bool) -> tuple[str, str]:
    """Return (label, hex_color) for a 0-100 risk score."""
    if score < 34:
        return "Low risk", "#34D399" if is_dark else "#15803D"
    if score < 67:
        return "Medium risk", "#FBBF24" if is_dark else "#D97706"
    return "High risk", "#FB7185" if is_dark else "#BE123C"


def normalize_clause_id(raw: str) -> str:
    """Normalize LLM-returned clause id like '[9.A.2]' -> '9.A.2'."""
    return raw.strip().strip("[]").split(",")[0].split()[0].strip() if raw and raw.strip() else ""


def find_chunk_for_clause(chunks: list, clause_ref: str):
    """Best-effort lookup matching a risk clause id back to its indexed Chunk."""
    ref = normalize_clause_id(clause_ref)
    if not ref:
        return None
    for c in chunks:
        if c.clause_id == ref or f"p{c.page_start}" == ref:
            return c
    # Prefix fallback (e.g. "9.A.2.vi" -> "9.A.2")
    matches = [c for c in chunks if c.clause_id and ref.startswith(c.clause_id + ".")]
    if matches:
        return max(matches, key=lambda c: len(c.clause_id or ""))
    # Loose substring fallback on heading/text
    for c in chunks:
        if c.clause_id and ref in c.clause_id:
            return c
    return None


def risk_report_markdown(pdf_name: str, score: int, level: str, items: list) -> str:
    lines = [
        f"# DocSy risk report: {pdf_name}",
        f"_Generated on {datetime.now():%Y-%m-%d %H:%M}_",
        "",
        f"**Overall risk score:** {score}/100 ({level})",
        "",
        "| Topic | Verdict | Severity | Clause | Summary |",
        "| --- | --- | --- | --- | --- |",
    ]
    for it in items:
        v = VERDICT_META.get(it.verdict, VERDICT_META["not_present"])["label"]
        summary = it.summary.replace("|", "\\|")
        lines.append(f"| {it.title} | {v} | {it.severity} | `{it.clause}` | {summary} |")
    lines.extend(["", "_AI-generated review based on retrieved clauses. Not legal advice._"])
    return "\n".join(lines)


def risk_report_json(pdf_name: str, score: int, level: str, items: list) -> str:
    payload = {
        "document": pdf_name,
        "generated_at": datetime.now().isoformat(timespec="seconds"),
        "risk_score": score,
        "risk_level": level,
        "disclaimer": "AI-generated review. Not legal advice.",
        "items": [
            {
                "id": it.id,
                "title": it.title,
                "severity": it.severity,
                "verdict": it.verdict,
                "clause": it.clause,
                "summary": it.summary,
            }
            for it in items
        ],
    }
    return json.dumps(payload, indent=2, ensure_ascii=False)


def chat_transcript_markdown(pdf_name: str, messages: list[dict]) -> str:
    lines = [
        f"# DocSy Q&A transcript: {pdf_name}",
        f"_Exported on {datetime.now():%Y-%m-%d %H:%M}_",
        "",
    ]
    for m in messages:
        if m["role"] == "user":
            lines.append(f"### Question\n{m['content']}\n")
        else:
            ans = m.get("answer")
            if ans:
                trust_lbl = TRUST_META.get(ans.trust, TRUST_META["low"])["label"]
                cites = ", ".join(f"[{c}]" for c in ans.citations) or "None"
                lines.append(
                    f"**Answer** ({trust_lbl} · similarity {ans.top_score:.2f} · citations: {cites})\n\n"
                    f"{ans.text}\n"
                )
            elif m.get("error"):
                lines.append(f"**Error:** {m['error']}\n")
    lines.append("_AI-generated answers grounded in retrieved clauses. Not legal advice._")
    return "\n".join(lines)


def build_followups(question: str, doc_type: str, citations: list[str]) -> dict[str, str]:
    """Generate short, contextual follow-up pill labels -> full prompts."""
    out: dict[str, str] = {}
    if citations:
        first = citations[0]
        out[f":material/zoom_in: Exceptions in [{first}]"] = (
            f"Are there any exceptions, caps, or special conditions linked to clause {first}?"
        )
    q_low = question.lower()
    if doc_type == "health_insurance":
        if "wait" not in q_low:
            out[":material/schedule: Waiting period?"] = (
                f"What waiting period applies in relation to: {question}"
            )
        if "limit" not in q_low and "cap" not in q_low:
            out[":material/payments: Any cost limit?"] = (
                f"Are there any sub-limits, deductibles, or co-payments for: {question}"
            )
    elif doc_type == "rental_lease":
        if "notice" not in q_low:
            out[":material/event: Notice rule?"] = "What notice period applies if either side ends the lease early?"
        if "penalty" not in q_low:
            out[":material/gavel: Any penalty?"] = f"Are there any penalties connected to: {question}"
    else:
        if "penalty" not in q_low:
            out[":material/gavel: Penalties?"] = f"Are there any penalties or fees related to: {question}"
    out[":material/summarize: Plain summary"] = f"Explain in 2 simple bullet points: {question}"
    return dict(list(out.items())[:3])
