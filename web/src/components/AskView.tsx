"use client";

import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  FileText,
  Loader2,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  User,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { extractKeywords, getSuggestedQuestions } from "@/lib/export";
import type { ChatMessage, ClauseItem, DrawerTarget, Language } from "@/lib/types";
import { HighlightText } from "./HighlightText";

function AnswerBody({
  text,
  sources,
  question,
  onInspect,
}: {
  text: string;
  sources: ClauseItem[];
  question: string;
  onInspect: (target: DrawerTarget) => void;
}) {
  const words = extractKeywords(question, 6);
  const tokens = text.split(/(\[[^\]]+\])/g);
  return (
    <div className="whitespace-pre-wrap text-sm leading-7 text-[var(--text)]">
      {tokens.map((tok, i) => {
        const m = tok.match(/^\[([^\]]+)\]$/);
        if (!m) return <span key={i}>{tok}</span>;
        const inner = m[1];
        const hit = sources.find(
          (s) =>
            inner.includes(s.label) ||
            (s.clause_id && inner.includes(s.clause_id))
        );
        if (!hit) {
          return (
            <span
              key={i}
              className="mx-0.5 inline-block rounded-md bg-[var(--surface-hover)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]"
            >
              {tok}
            </span>
          );
        }
        return (
          <button
            key={i}
            type="button"
            onClick={() => onInspect({ clause: hit, highlightWords: words })}
            title={`Inspect clause ${hit.label} on page ${hit.page_start}`}
            className="mx-0.5 inline-flex items-center gap-1 rounded-md border border-[var(--risk-med-border)] bg-[var(--primary-soft)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--primary)] transition hover:brightness-115 cursor-pointer"
          >
            {tok}
          </button>
        );
      })}
    </div>
  );
}

function TracePanel({ msg }: { msg: ChatMessage }) {
  const [open, setOpen] = useState(false);
  const ans = msg.answer;
  if (!ans) return null;

  const nScan = ans.trace.length;
  const nOk = ans.citations.length;
  const nDrop = ans.dropped_citations.length;

  return (
    <div className="mb-3 rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/45">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left text-xs text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
      >
        <span className="inline-flex items-center gap-2 font-medium">
          <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
          {ans.abstained
            ? `Evidence check · Abstained (${nScan} scanned)`
            : `Hybrid RRF · ${nScan} scanned · ${nOk} verified cite${nOk === 1 ? "" : "s"}${
                nDrop ? ` · ${nDrop} dropped` : ""
              }`}
        </span>
        {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {open && (
        <div className="space-y-3 border-t border-[var(--border)] px-3.5 py-3 text-xs">
          <div>
            <div className="mb-1.5 font-semibold text-[var(--text)]">
              1. Dense + keyword fusion (Hybrid RRF)
            </div>
            <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
              <table className="w-full text-left font-mono text-[11px]">
                <thead className="bg-[var(--surface)] text-[var(--text-subtle)]">
                  <tr>
                    <th className="px-2.5 py-1.5">Rank</th>
                    <th className="px-2.5 py-1.5">Clause</th>
                    <th className="px-2.5 py-1.5">Page</th>
                    <th className="px-2.5 py-1.5">Vector</th>
                    <th className="px-2.5 py-1.5">Cosine</th>
                    <th className="px-2.5 py-1.5">BM25</th>
                    <th className="px-2.5 py-1.5">RRF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {ans.trace.map((r) => (
                    <tr key={`${msg.id}-${r.rank}`} className="text-[var(--text-muted)]">
                      <td className="px-2.5 py-1.5 font-semibold text-[var(--text)]">#{r.rank}</td>
                      <td className="px-2.5 py-1.5 text-[var(--primary)]">[{r.label}]</td>
                      <td className="px-2.5 py-1.5">p.{r.page}</td>
                      <td className="px-2.5 py-1.5">{r.vector_rank ? `#${r.vector_rank}` : "—"}</td>
                      <td className="px-2.5 py-1.5">{r.vector_score !== null ? r.vector_score.toFixed(3) : "—"}</td>
                      <td className="px-2.5 py-1.5">{r.bm25_rank ? `#${r.bm25_rank}` : "—"}</td>
                      <td className="px-2.5 py-1.5">{r.rrf_score.toFixed(4)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[var(--text)]">2. Citation check:</span>
            {ans.abstained ? (
              <span className="rounded-full border border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] px-2.5 py-0.5 text-[var(--risk-med)]">
                Abstained — {ans.abstain_reason}
              </span>
            ) : (
              <>
                {ans.citations.map((c) => (
                  <span
                    key={c}
                    className="rounded-full border border-[var(--risk-low-border)] bg-[var(--risk-low-bg)] px-2 py-0.5 font-mono text-[var(--risk-low)]"
                  >
                    ✓ [{c}]
                  </span>
                ))}
                {ans.dropped_citations.map((c) => (
                  <span
                    key={c}
                    className="rounded-full border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] px-2 py-0.5 font-mono text-[var(--risk-high)]"
                  >
                    ✕ dropped [{c}]
                  </span>
                ))}
                {ans.dropped_citations.length === 0 && (
                  <span className="text-[var(--text-subtle)]">Zero invented citations</span>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function AskView({
  filename,
  docType,
  docLabel,
  language,
  topK,
  messages,
  loading,
  geminiConfigured,
  onSend,
  onClear,
  onFeedback,
  onInspect,
}: {
  filename: string;
  docType: string;
  docLabel: string;
  language: Language;
  topK: number;
  messages: ChatMessage[];
  loading: boolean;
  geminiConfigured: boolean;
  onSend: (q: string) => void;
  onClear: () => void;
  onFeedback: (id: string, fb: "up" | "down") => void;
  onInspect: (target: DrawerTarget) => void;
}) {
  const [draft, setDraft] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, loading]);

  const groups = getSuggestedQuestions(docType);
  const latest = messages[messages.length - 1];
  const followups =
    latest && latest.role === "assistant" && !loading ? latest.followups || [] : [];

  const submit = () => {
    const q = draft.trim();
    if (!q || loading) return;
    setDraft("");
    onSend(q);
  };

  const copyAnswer = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-col gap-4 animate-fade-up">
      {/* Sub-header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <span>
          Grounded in <strong className="text-[var(--text)]">{filename}</strong> · Replying in{" "}
          <strong className="text-[var(--text)]">{language}</strong> · Top{" "}
          <span className="font-mono text-[var(--primary)]">{topK}</span> Hybrid RRF clauses
        </span>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--risk-high)] cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear chat
          </button>
        )}
      </div>

      {!geminiConfigured && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] px-4 py-2.5 text-xs text-[var(--risk-med)]">
          <ShieldAlert className="h-4 w-4 shrink-0" />
          Set <strong>GEMINI_API_KEY</strong> on the Railway backend to enable grounded Q&amp;A.
        </div>
      )}

      {/* Empty state starter suggestions */}
      {messages.length === 0 && !loading && (
        <div className="glass-card p-6 sm:p-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-2xl font-extrabold text-[var(--text)]">
              Ask your document anything
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">
              Every answer includes verified inline citations and opens directly to the highlighted PDF page.
            </p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {Object.entries(groups).map(([group, qs]) => (
              <div
                key={group}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface-hover)]/45 p-4"
              >
                <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
                  {group}
                </div>
                <div className="space-y-2">
                  {qs.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onSend(q)}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-left text-xs font-medium text-[var(--text)] transition hover:border-[var(--primary)] hover:text-[var(--primary)] cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-5 text-center text-[11px] text-[var(--text-subtle)]">
            Detected as <strong className="text-[var(--text-muted)]">{docLabel}</strong> · Try asking something unanswerable to watch DocSy refuse instead of guessing.
          </p>
        </div>
      )}

      {/* Messages */}
      <div className="space-y-4">
        {messages.map((m) => {
          if (m.role === "user") {
            return (
              <div key={m.id} className="flex justify-end">
                <div className="flex max-w-[85%] items-start gap-2.5 sm:max-w-[72%]">
                  <div className="rounded-2xl rounded-tr-md bg-gradient-to-br from-[#e0b464] to-[#c8963e] px-4 py-3 text-sm font-medium leading-relaxed text-[#09090b] shadow-lg shadow-amber-500/15">
                    {m.content}
                  </div>
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]">
                    <User className="h-4 w-4" />
                  </div>
                </div>
              </div>
            );
          }

          const ans = m.answer;
          const pct = ans
            ? ans.trust === "high"
              ? 96
              : ans.trust === "medium"
              ? 62
              : 18
            : 0;
          const trustColor =
            ans?.trust === "high"
              ? "var(--risk-low)"
              : ans?.trust === "medium"
              ? "var(--risk-med)"
              : "var(--risk-high)";
          const trustBadge =
            ans?.trust === "high"
              ? "border-[var(--risk-low-border)] bg-[var(--risk-low-bg)] text-[var(--risk-low)]"
              : ans?.trust === "medium"
              ? "border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] text-[var(--risk-med)]"
              : "border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] text-[var(--risk-high)]";

          return (
            <div key={m.id} className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
                <ShieldCheck className="h-4 w-4" />
              </div>

              <div className="glass-card min-w-0 flex-1 p-4 sm:p-5">
                {m.error ? (
                  <div className="flex items-center gap-2 text-sm text-[var(--risk-high)]">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{m.error}</span>
                  </div>
                ) : (
                  ans && (
                    <>
                      <TracePanel msg={m} />

                      {/* Trust row */}
                      <div className="mb-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold capitalize ${trustBadge}`}
                          >
                            {ans.trust === "high"
                              ? "High confidence"
                              : ans.trust === "medium"
                              ? "Medium confidence"
                              : "No evidence"}
                          </span>
                          <span className="font-mono text-[11px] text-[var(--text-subtle)]">
                            similarity {ans.top_score.toFixed(2)}
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--border)]">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${pct}%`, background: trustColor }}
                          />
                        </div>
                      </div>

                      <AnswerBody
                        text={ans.text}
                        sources={ans.sources}
                        question={m.question || ""}
                        onInspect={onInspect}
                      />

                      {/* Verified source chips */}
                      {ans.sources.length > 0 && (
                        <div className="mt-4 border-t border-[var(--border)] pt-3">
                          <div className="mb-2 flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                              Verified sources ({ans.sources.length})
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSources((p) => ({ ...p, [m.id]: !p[m.id] }))
                              }
                              className="text-[11px] font-medium text-[var(--primary)] hover:underline cursor-pointer"
                            >
                              {expandedSources[m.id] ? "Hide excerpts" : "Preview excerpts"}
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {ans.sources.map((src) => (
                              <button
                                key={src.chunk_id}
                                type="button"
                                onClick={() =>
                                  onInspect({
                                    clause: src,
                                    highlightWords: extractKeywords(m.question || "", 6),
                                  })
                                }
                                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-hover)] px-3 py-1.5 text-xs font-medium text-[var(--text)] transition hover:border-[var(--primary)] cursor-pointer"
                              >
                                <FileText className="h-3.5 w-3.5 text-[var(--primary)]" />
                                <span className="font-mono font-semibold">[{src.label}]</span>
                                <span className="text-[var(--text-subtle)]">p.{src.page_start}</span>
                                <Eye className="h-3 w-3 text-[var(--text-subtle)]" />
                              </button>
                            ))}
                          </div>

                          {expandedSources[m.id] && (
                            <div className="mt-3 space-y-2.5">
                              {ans.sources.map((src) => (
                                <div
                                  key={`exp-${src.chunk_id}`}
                                  className="rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/45 p-3 text-xs leading-relaxed text-[var(--text-muted)]"
                                >
                                  <div className="mb-1 font-semibold text-[var(--text)]">
                                    <span className="font-mono text-[var(--primary)]">
                                      [{src.label}]
                                    </span>{" "}
                                    {src.heading || ""} · p.{src.page_start}
                                  </div>
                                  <HighlightText
                                    text={src.text}
                                    words={extractKeywords(m.question || "", 6)}
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Action bar */}
                      <div className="mt-3 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onFeedback(m.id, "up")}
                          aria-label="Helpful answer"
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition cursor-pointer ${
                            m.feedback === "up"
                              ? "border-[var(--risk-low-border)] bg-[var(--risk-low-bg)] text-[var(--risk-low)]"
                              : "border-transparent text-[var(--text-subtle)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
                          }`}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onFeedback(m.id, "down")}
                          aria-label="Unhelpful answer"
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition cursor-pointer ${
                            m.feedback === "down"
                              ? "border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] text-[var(--risk-high)]"
                              : "border-transparent text-[var(--text-subtle)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
                          }`}
                        >
                          <ThumbsDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => copyAnswer(m.id, ans.text)}
                          className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium text-[var(--text-subtle)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)] cursor-pointer"
                        >
                          {copiedId === m.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          {copiedId === m.id ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </>
                  )
                )}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
            <div className="glass-card flex-1 p-4">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
                <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--primary)]" />
                Searching clauses with Hybrid RRF and verifying citations…
              </div>
              <div className="mt-3 space-y-2">
                <div className="h-3 w-4/5 animate-pulse rounded bg-[var(--border-strong)]" />
                <div className="h-3 w-3/5 animate-pulse rounded bg-[var(--border)]" />
              </div>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Follow-up pills */}
      {followups.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {followups.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onSend(q)}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition hover:border-[var(--primary)] hover:text-[var(--primary)] cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <div className="sticky bottom-3 z-20">
        <div className="glass-card flex items-end gap-2 p-2 shadow-2xl">
          <textarea
            rows={1}
            value={draft}
            disabled={loading}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={`Ask anything about ${filename}… (Enter to send)`}
            aria-label="Ask a question about the document"
            className="max-h-32 min-h-[42px] flex-1 resize-none bg-transparent px-3 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none"
          />
          <button
            type="button"
            disabled={!draft.trim() || loading}
            onClick={submit}
            aria-label="Send question"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#e0b464] to-[#c8963e] px-4 text-sm font-semibold text-[#09090b] shadow-lg shadow-amber-500/15 transition hover:brightness-110 disabled:opacity-45 cursor-pointer"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            <span className="hidden sm:inline">Ask</span>
          </button>
        </div>
      </div>
    </div>
  );
}
