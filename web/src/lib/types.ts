export type ViewId = "risk" | "ask" | "clauses" | "pdf" | "compare" | "saved";
export type Language = "English" | "Hindi" | "Hinglish";
export type Verdict = "risky" | "caution" | "safe" | "not_present";
export type Severity = "high" | "medium" | "low";

export interface HealthInfo {
  status: string;
  version: string;
  auth_enabled?: boolean;
  model_loaded: boolean;
  gemini_configured: boolean;
  sample_available: boolean;
  indexed_docs: number;
}

export interface UserStats {
  documents_analyzed: number;
  risk_scans: number;
  questions_saved: number;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: "user" | "guest" | string;
  preferred_language: Language;
  created_at: string;
  stats: UserStats;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}

export interface SavedDocRecord {
  doc_id: string;
  filename: string;
  doc_type: string;
  doc_label: string;
  total_pages: number;
  indexed_pages: number;
  clause_count: number;
  risk_score: number | null;
  risk_level: string | null;
  is_sample: boolean;
  updated_at: string;
}

export interface SavedChatRecord {
  id: string;
  question: string;
  answer: AskResponse;
  created_at: string;
}

export interface DocumentSummary {
  doc_id: string;
  filename: string;
  doc_type: "health_insurance" | "rental_lease" | "loan_credit" | "general";
  doc_label: string;
  size_kb: number;
  total_pages: number;
  indexed_pages: number;
  skipped_pages: number[];
  word_count: number;
  clause_count: number;
  sections: string[];
  is_sample: boolean;
  has_risk_report: boolean;
}

export interface ClauseItem {
  chunk_id: string;
  clause_id: string | null;
  label: string;
  heading: string | null;
  text: string;
  page_start: number;
  page_end: number;
  words: number;
  section: string;
}

export interface PageDensity {
  page: number;
  label: string;
  clauses: number;
}

export interface ClausesResponse {
  doc_id: string;
  total: number;
  clauses: ClauseItem[];
  page_density: PageDensity[];
}

export interface RiskPattern {
  id: string;
  title: string;
  query: string;
  severity: Severity;
}

export interface RiskItem {
  id: string;
  title: string;
  severity: Severity;
  verdict: Verdict;
  summary: string;
  clause: string;
}

export interface RiskReport {
  ready: boolean;
  score: number | null;
  level: string | null;
  items: RiskItem[];
}

export interface TraceRow {
  rank: number;
  label: string;
  page: number;
  rrf_score: number;
  vector_rank: number | null;
  vector_score: number | null;
  bm25_rank: number | null;
  bm25_score: number | null;
}

export interface AskResponse {
  text: string;
  trust: "high" | "medium" | "low";
  top_score: number;
  citations: string[];
  dropped_citations: string[];
  abstained: boolean;
  abstain_reason: string;
  sources: ClauseItem[];
  trace: TraceRow[];
}

export interface SearchHitSimple {
  rank: number;
  label: string;
  page: number;
  score: number;
  heading: string;
}

export interface SearchLabResponse {
  query: string;
  top_cosine: number;
  vector_only: SearchHitSimple[];
  bm25_only: SearchHitSimple[];
  trace: {
    rank: number;
    clause: ClauseItem;
    rrf_score: number;
    vector_rank: number | null;
    vector_score: number | null;
    bm25_rank: number | null;
    bm25_score: number | null;
  }[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content?: string;
  question?: string;
  answer?: AskResponse;
  error?: string;
  feedback?: "up" | "down" | null;
  followups?: string[];
  timestamp: string;
}

export interface DrawerTarget {
  clause: ClauseItem;
  highlightWords: string[];
  riskItem?: RiskItem;
}

export interface KeyFactItem {
  value: string;
  clause: string;
  page: number;
  heading: string;
  snippet: string;
}

export interface KeyTopicHit {
  id: string;
  title: string;
  count: number;
  first_clause: string;
  first_page: number;
}

export interface KeyFactsResponse {
  durations: KeyFactItem[];
  percentages: KeyFactItem[];
  amounts: KeyFactItem[];
  topics: KeyTopicHit[];
}

export interface CompareDocSide {
  present: boolean;
  count: number;
  clause: string | null;
  page: number | null;
  numbers: string[];
  snippet: string;
}

export interface CompareTopicRow {
  id: string;
  title: string;
  status: "both" | "only_a" | "only_b";
  doc_a: CompareDocSide;
  doc_b: CompareDocSide;
}

export interface CompareResponse {
  doc_a: { filename: string; pages: number; clauses: number; words: number };
  doc_b: { filename: string; pages: number; clauses: number; words: number };
  summary: { both: number; only_a: number; only_b: number; total_compared: number };
  matrix: CompareTopicRow[];
}

export interface BookmarkItem {
  doc_id: string;
  filename: string;
  clause: ClauseItem;
  note: string;
  created_at: string;
  done?: boolean;
  isCustom?: boolean;
}
