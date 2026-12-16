import json
import re
from dataclasses import dataclass
from pathlib import Path

import yaml

from ..generation.llm_client import LLMClient
from ..generation.prompts import clause_label
from ..retrieval.hybrid import HybridRetriever

PATTERNS = Path(__file__).parent / "patterns.yaml"
WEIGHT = {"high": 3, "medium": 2, "low": 1}
POINTS = {"risky": 1.0, "caution": 0.5, "safe": 0.0, "not_present": 0.0}

SYSTEM = """You review a contract/policy for consumer risk.
For each numbered topic you get CONTEXT clauses. Decide using ONLY that context:
- "risky": the clause clearly disadvantages the policyholder (limits, penalties, strict conditions)
- "caution": a condition the reader should know about
- "safe": favourable or neutral
- "not_present": context does not address the topic
Reply with ONLY a JSON list, no markdown:
[{"id": "<topic id>", "verdict": "...", "summary": "one plain sentence with the key number", "clause": "<clause id from context>"}]"""


@dataclass
class RiskItem:
    id: str
    title: str
    severity: str
    verdict: str
    summary: str
    clause: str


def _parse(text: str) -> list[dict]:
    text = re.sub(r"^```(?:json)?|```$", "", text.strip(), flags=re.M).strip()
    return json.loads(text)


def analyze(retriever: HybridRetriever, llm: LLMClient | None = None) -> tuple[int, list[RiskItem]]:
    llm = llm or LLMClient()
    patterns = yaml.safe_load(PATTERNS.read_text(encoding="utf-8"))

    blocks = []
    for p in patterns:
        hits = [c for c, _ in retriever.search(p["query"], k=2)]
        ctx = "\n".join(f"[{clause_label(c)}] {c.text[:700]}" for c in hits)
        blocks.append(f"TOPIC {p['id']}: {p['title']}\nCONTEXT:\n{ctx}")

    reply = llm.generate(SYSTEM, "\n\n".join(blocks))
    by_id = {r["id"]: r for r in _parse(reply)}

    items, earned, total = [], 0.0, 0.0
    for p in patterns:
        r = by_id.get(p["id"], {})
        verdict = r.get("verdict", "not_present")
        items.append(RiskItem(p["id"], p["title"], p["severity"], verdict,
                              r.get("summary", ""), str(r.get("clause", ""))))
        w = WEIGHT[p["severity"]]
        total += w
        earned += w * POINTS.get(verdict, 0.0)
    score = round(100 * earned / total) if total else 0
    return score, items