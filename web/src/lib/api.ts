import type {
  AskResponse,
  ClausesResponse,
  DocumentSummary,
  HealthInfo,
  Language,
  RiskPattern,
  RiskReport,
  SearchLabResponse,
} from "./types";

const RAW_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
export const API_BASE = RAW_BASE.replace(/\/+$/, "");

async function parseResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.detail) msg = String(data.detail);
    } catch {
      // keep fallback
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export async function fetchHealth(): Promise<HealthInfo> {
  const res = await fetch(`${API_BASE}/api/health`, { cache: "no-store" });
  return parseResponse<HealthInfo>(res);
}

export async function fetchRiskPatterns(): Promise<RiskPattern[]> {
  const res = await fetch(`${API_BASE}/api/risk-patterns`, { cache: "force-cache" });
  const data = await parseResponse<{ patterns: RiskPattern[] }>(res);
  return data.patterns;
}

export async function uploadPdf(file: File, skipPages = ""): Promise<DocumentSummary> {
  const form = new FormData();
  form.append("file", file);
  form.append("skip_pages", skipPages);
  const res = await fetch(`${API_BASE}/api/documents`, {
    method: "POST",
    body: form,
  });
  return parseResponse<DocumentSummary>(res);
}

export async function loadSamplePdf(skipPages = ""): Promise<DocumentSummary> {
  const res = await fetch(`${API_BASE}/api/documents/sample`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ skip_pages: skipPages }),
  });
  return parseResponse<DocumentSummary>(res);
}

export async function fetchClauses(docId: string): Promise<ClausesResponse> {
  const res = await fetch(`${API_BASE}/api/documents/${docId}/clauses`, { cache: "no-store" });
  return parseResponse<ClausesResponse>(res);
}

export async function fetchRisk(docId: string): Promise<RiskReport> {
  const res = await fetch(`${API_BASE}/api/documents/${docId}/risk`, { cache: "no-store" });
  return parseResponse<RiskReport>(res);
}

export async function runRiskAnalysis(docId: string, force = false): Promise<RiskReport> {
  const res = await fetch(`${API_BASE}/api/documents/${docId}/risk`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ force }),
  });
  return parseResponse<RiskReport>(res);
}

export async function askQuestion(
  docId: string,
  question: string,
  k: number,
  language: Language
): Promise<AskResponse> {
  const res = await fetch(`${API_BASE}/api/documents/${docId}/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, k, language }),
  });
  return parseResponse<AskResponse>(res);
}

export async function runSearchLab(
  docId: string,
  query: string,
  k = 5
): Promise<SearchLabResponse> {
  const res = await fetch(`${API_BASE}/api/documents/${docId}/search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, k }),
  });
  return parseResponse<SearchLabResponse>(res);
}

export function pageImageUrl(
  docId: string,
  pageNo: number,
  highlightTerms: string[] = [],
  zoom = 1.6
): string {
  const params = new URLSearchParams();
  const clean = highlightTerms
    .map((t) => t.trim())
    .filter((t) => t.length >= 3)
    .slice(0, 6);
  if (clean.length) params.set("q", clean.join(","));
  params.set("zoom", String(zoom));
  return `${API_BASE}/api/documents/${docId}/pages/${pageNo}.png?${params.toString()}`;
}
