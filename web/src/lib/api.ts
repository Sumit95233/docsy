import type {
  AskResponse,
  AuthResponse,
  ClausesResponse,
  CompareResponse,
  DocumentSummary,
  HealthInfo,
  KeyFactsResponse,
  Language,
  RiskPattern,
  RiskReport,
  SavedChatRecord,
  SavedDocRecord,
  SearchLabResponse,
  UserProfile,
} from "./types";

const RAW_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
export const API_BASE = RAW_BASE.replace(/\/+$/, "");

let riskPatternsPromise: Promise<RiskPattern[]> | null = null;

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 25000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("Server is taking longer than usual — please try again in a moment.");
    }
    throw new Error("Could not reach DocSy server. Check your internet or retry shortly.");
  } finally {
    clearTimeout(timer);
  }
}

function authHeaders(token?: string | null): Record<string, string> {
  return token ? { Authorization: `Bearer ${token}` } : {};
}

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
  const res = await fetchWithTimeout(`${API_BASE}/api/health`, { cache: "no-store" }, 15000);
  return parseResponse<HealthInfo>(res);
}

export function fetchRiskPatterns(): Promise<RiskPattern[]> {
  if (!riskPatternsPromise) {
    riskPatternsPromise = fetchWithTimeout(`${API_BASE}/api/risk-patterns`, { cache: "force-cache" }, 15000)
      .then((res) => parseResponse<{ patterns: RiskPattern[] }>(res))
      .then((d) => d.patterns)
      .catch((err) => {
        riskPatternsPromise = null;
        throw err;
      });
  }
  return riskPatternsPromise;
}

// ---------------- Auth ----------------
export async function registerUser(
  name: string,
  email: string,
  password: string
): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password }),
  });
  return parseResponse<AuthResponse>(res);
}

export async function loginUser(email: string, password: string): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  return parseResponse<AuthResponse>(res);
}

export async function loginGuest(): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/api/auth/guest`, { method: "POST" });
  return parseResponse<AuthResponse>(res);
}

export async function fetchMe(token: string): Promise<UserProfile> {
  const res = await fetch(`${API_BASE}/api/auth/me`, {
    headers: authHeaders(token),
    cache: "no-store",
  });
  const data = await parseResponse<{ user: UserProfile }>(res);
  return data.user;
}

export async function updateProfile(
  token: string,
  patch: { name?: string; preferred_language?: Language }
): Promise<UserProfile> {
  const res = await fetch(`${API_BASE}/api/auth/me`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(patch),
  });
  const data = await parseResponse<{ user: UserProfile }>(res);
  return data.user;
}

export async function changePassword(
  token: string,
  current_password: string,
  new_password: string
): Promise<void> {
  const res = await fetch(`${API_BASE}/api/auth/password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify({ current_password, new_password }),
  });
  await parseResponse<{ ok: boolean }>(res);
}

// ---------------- History ----------------
export async function fetchHistoryDocs(token: string): Promise<SavedDocRecord[]> {
  const res = await fetch(`${API_BASE}/api/history/documents`, {
    headers: authHeaders(token),
    cache: "no-store",
  });
  const data = await parseResponse<{ documents: SavedDocRecord[] }>(res);
  return data.documents;
}

export async function deleteHistoryDoc(token: string, docId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/history/documents/${docId}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
  await parseResponse<{ ok: boolean }>(res);
}

export async function fetchHistoryChats(
  token: string,
  docId: string
): Promise<SavedChatRecord[]> {
  const res = await fetch(`${API_BASE}/api/history/documents/${docId}/chats`, {
    headers: authHeaders(token),
    cache: "no-store",
  });
  const data = await parseResponse<{ chats: SavedChatRecord[] }>(res);
  return data.chats;
}

export async function clearHistoryChats(token: string, docId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/history/documents/${docId}/chats`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
  await parseResponse<{ ok: boolean }>(res);
}

// ---------------- Documents & RAG ----------------
export async function uploadPdf(
  file: File,
  skipPages = "",
  token?: string | null
): Promise<DocumentSummary> {
  const form = new FormData();
  form.append("file", file);
  form.append("skip_pages", skipPages);
  const res = await fetchWithTimeout(
    `${API_BASE}/api/documents`,
    { method: "POST", headers: authHeaders(token), body: form },
    50000
  );
  return parseResponse<DocumentSummary>(res);
}

export async function loadSamplePdf(
  skipPages = "",
  token?: string | null,
  variant: "a" | "b" = "a"
): Promise<DocumentSummary> {
  const res = await fetchWithTimeout(
    `${API_BASE}/api/documents/sample`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders(token) },
      body: JSON.stringify({ skip_pages: skipPages, variant }),
    },
    45000
  );
  return parseResponse<DocumentSummary>(res);
}

export async function fetchClauses(docId: string): Promise<ClausesResponse> {
  const res = await fetchWithTimeout(`${API_BASE}/api/documents/${docId}/clauses`, { cache: "no-store" }, 25000);
  return parseResponse<ClausesResponse>(res);
}

export async function fetchRisk(
  docId: string,
  token?: string | null
): Promise<RiskReport> {
  const res = await fetchWithTimeout(
    `${API_BASE}/api/documents/${docId}/risk`,
    { headers: authHeaders(token), cache: "no-store" },
    20000
  );
  return parseResponse<RiskReport>(res);
}

export async function runRiskAnalysis(
  docId: string,
  force = false,
  token?: string | null
): Promise<RiskReport> {
  const res = await fetchWithTimeout(
    `${API_BASE}/api/documents/${docId}/risk`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders(token) },
      body: JSON.stringify({ force }),
    },
    65000
  );
  return parseResponse<RiskReport>(res);
}

export async function askQuestion(
  docId: string,
  question: string,
  k: number,
  language: Language,
  token?: string | null
): Promise<AskResponse> {
  const res = await fetchWithTimeout(
    `${API_BASE}/api/documents/${docId}/ask`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders(token) },
      body: JSON.stringify({ question, k, language }),
    },
    60000
  );
  return parseResponse<AskResponse>(res);
}

export async function runSearchLab(
  docId: string,
  query: string,
  k = 5
): Promise<SearchLabResponse> {
  const res = await fetchWithTimeout(
    `${API_BASE}/api/documents/${docId}/search`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, k }),
    },
    25000
  );
  return parseResponse<SearchLabResponse>(res);
}

export async function fetchKeyFacts(docId: string): Promise<KeyFactsResponse> {
  const res = await fetchWithTimeout(`${API_BASE}/api/documents/${docId}/facts`, { cache: "no-store" }, 20000);
  return parseResponse<KeyFactsResponse>(res);
}

export async function compareWithPdf(docId: string, file: File): Promise<CompareResponse> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetchWithTimeout(
    `${API_BASE}/api/documents/${docId}/compare`,
    { method: "POST", body: form },
    50000
  );
  return parseResponse<CompareResponse>(res);
}

export async function compareWithSample(docId: string): Promise<CompareResponse> {
  const res = await fetchWithTimeout(
    `${API_BASE}/api/documents/${docId}/compare/sample`,
    { method: "POST" },
    35000
  );
  return parseResponse<CompareResponse>(res);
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
