import type { ChatMessage, ClauseItem, RiskReport } from "./types";

const STOP_WORDS = new Set([
  "the", "is", "are", "was", "were", "a", "an", "of", "to", "and", "or", "for",
  "in", "on", "at", "my", "me", "i", "can", "could", "what", "when", "where",
  "who", "why", "does", "do", "did", "how", "will", "would", "if", "this",
  "that", "with", "about", "there", "have", "has", "any", "it",
]);

export function extractKeywords(text: string, limit = 6): string[] {
  const seen = new Set<string>();
  const matches = text.toLowerCase().match(/[a-z0-9]{3,}/g) || [];
  for (const w of matches) {
    if (!STOP_WORDS.has(w)) {
      seen.add(w);
      if (seen.size >= limit) break;
    }
  }
  return Array.from(seen);
}

export function normalizeClauseRef(raw: string): string {
  if (!raw) return "";
  return raw.trim().replace(/^\[|\]$/g, "").split(",")[0].split(/\s+/)[0].trim();
}

export function findClauseForRef(clauses: ClauseItem[], rawRef: string): ClauseItem | null {
  const ref = normalizeClauseRef(rawRef);
  if (!ref) return null;
  const exact = clauses.find((c) => c.clause_id === ref || c.label === ref);
  if (exact) return exact;
  const prefixes = clauses.filter(
    (c) => c.clause_id && ref.startsWith(`${c.clause_id}.`)
  );
  if (prefixes.length > 0) {
    return prefixes.sort((a, b) => (b.clause_id?.length || 0) - (a.clause_id?.length || 0))[0];
  }
  return clauses.find((c) => c.clause_id && c.clause_id.includes(ref)) || null;
}

export function triggerDownload(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportRiskMarkdown(filename: string, risk: RiskReport): string {
  const lines = [
    `# DocSy risk report: ${filename}`,
    `_Generated ${new Date().toISOString().slice(0, 16).replace("T", " ")}_`,
    "",
    `**Overall risk score:** ${risk.score}/100 (${risk.level})`,
    "",
    "| Topic | Verdict | Severity | Clause | Summary |",
    "| --- | --- | --- | --- | --- |",
    ...risk.items.map(
      (i) =>
        `| ${i.title} | ${i.verdict.replace("_", " ")} | ${i.severity} | \`${i.clause}\` | ${i.summary.replace(/\|/g, "\\|")} |`
    ),
    "",
    "_AI-generated review grounded in retrieved clauses. Not legal advice._",
  ];
  return lines.join("\n");
}

export function exportRiskJson(filename: string, risk: RiskReport): string {
  return JSON.stringify(
    {
      document: filename,
      generated_at: new Date().toISOString(),
      risk_score: risk.score,
      risk_level: risk.level,
      disclaimer: "AI-generated review. Not legal advice.",
      items: risk.items,
    },
    null,
    2
  );
}

export function exportChatMarkdown(filename: string, messages: ChatMessage[]): string {
  const lines = [`# DocSy Q&A transcript: ${filename}`, ""];
  for (const m of messages) {
    if (m.role === "user") {
      lines.push(`### Question\n${m.content}\n`);
    } else if (m.answer) {
      const cites = m.answer.citations.map((c) => `[${c}]`).join(", ") || "None";
      lines.push(
        `**Answer** (${m.answer.trust} confidence · similarity ${m.answer.top_score.toFixed(2)} · citations: ${cites})\n\n${m.answer.text}\n`
      );
    } else if (m.error) {
      lines.push(`**Error:** ${m.error}\n`);
    }
  }
  lines.push("_AI-generated answers. Not legal advice._");
  return lines.join("\n");
}

export function exportClausesCsv(clauses: ClauseItem[]): string {
  const esc = (v: string | number | null) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [
    ["Clause", "Heading", "Page start", "Page end", "Words", "Text"].join(","),
    ...clauses.map((c) =>
      [esc(c.label), esc(c.heading || ""), c.page_start, c.page_end, c.words, esc(c.text)].join(",")
    ),
  ];
  return rows.join("\n");
}

export function getSuggestedQuestions(docType: string): Record<string, string[]> {
  if (docType === "health_insurance") {
    return {
      Coverage: ["Is knee replacement covered?", "Is maternity covered?", "Is road ambulance covered?"],
      Costs: ["What is the room rent limit?", "Is there any co-payment?", "Can I cancel and get a refund?"],
      Exclusions: ["Is cricket injury covered?", "Is dental treatment covered?", "What are the waiting periods?"],
    };
  }
  if (docType === "rental_lease") {
    return {
      Payments: ["When is the security deposit refunded?", "When can rent increase?", "Late rent penalties?"],
      Exit: ["What is the lock-in period?", "Notice period to vacate?", "Early termination terms?"],
      Rules: ["Who pays for major repairs?", "Is subletting allowed?", "Are pets permitted?"],
    };
  }
  if (docType === "loan_credit") {
    return {
      Rates: ["Fixed or floating interest rate?", "Any prepayment or foreclosure fee?", "Late payment charges?"],
      Default: ["What counts as an event of default?", "Can the lender recall early?", "Collateral terms?"],
    };
  }
  return {
    Key: ["What are the key obligations and limits?", "What is the renewal policy?"],
    Risk: ["Can I cancel and get a refund?", "What are the major exclusions?"],
  };
}

export function buildFollowups(question: string, docType: string, citations: string[]): string[] {
  const list: string[] = [];
  if (citations[0]) {
    list.push(`Are there any exceptions or caps linked to clause ${citations[0]}?`);
  }
  const q = question.toLowerCase();
  if (docType === "health_insurance") {
    if (!q.includes("wait")) list.push(`What waiting period applies to: ${question}`);
    if (!q.includes("limit") && !q.includes("cap")) list.push(`Any sub-limit or co-pay for: ${question}`);
  } else {
    if (!q.includes("penalt")) list.push(`Are there any penalties connected to: ${question}`);
  }
  list.push(`Summarize in 2 simple bullet points: ${question}`);
  return list.slice(0, 3);
}
