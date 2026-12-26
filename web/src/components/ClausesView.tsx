"use client";

import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  FlaskConical,
  LayoutGrid,
  Loader2,
  Search,
  Table2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { runSearchLab } from "@/lib/api";
import { extractKeywords } from "@/lib/export";
import type {
  ClauseItem,
  DrawerTarget,
  PageDensity,
  SearchLabResponse,
} from "@/lib/types";
import { HighlightText } from "./HighlightText";

const PAGE_SIZE = 12;
const QUICK_TERMS = ["waiting", "room rent", "refund", "cancel", "excluded", "penalty", "notice", "fee"];

export function ClausesView({
  docId,
  docType,
  clauses,
  sections,
  pageDensity,
  initialMode = "browse",
  bookmarkedIds,
  onToggleBookmark,
  onInspect,
}: {
  docId: string;
  docType: string;
  clauses: ClauseItem[];
  sections: string[];
  pageDensity: PageDensity[];
  initialMode?: "browse" | "lab";
  bookmarkedIds?: Set<string>;
  onToggleBookmark?: (clause: ClauseItem) => void;
  onInspect: (target: DrawerTarget) => void;
}) {
  const [mode, setMode] = useState<"browse" | "lab">(initialMode);
  const [kw, setKw] = useState("");
  const [sec, setSec] = useState("all");
  const [pageFilter, setPageFilter] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<"doc" | "longest" | "shortest">("doc");
  const [layout, setLayout] = useState<"cards" | "table">("cards");
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  // Smart Search (Vector + BM25 + RRF) state
  const [labQ, setLabQ] = useState(
    docType === "health_insurance" ? "Is knee replacement covered?" : ""
  );
  const [labK, setLabK] = useState(5);
  const [labLoading, setLabLoading] = useState(false);
  const [labRes, setLabRes] = useState<SearchLabResponse | null>(null);
  const [labErr, setLabErr] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const needle = kw.trim().toLowerCase();
    const list = clauses
      .filter((c) => sec === "all" || c.section === sec)
      .filter((c) => pageFilter === null || (c.page_start <= pageFilter && c.page_end >= pageFilter))
      .filter(
        (c) =>
          !needle ||
          `${c.label} ${c.heading || ""} ${c.text}`.toLowerCase().includes(needle)
      );
    if (sortBy === "longest") return [...list].sort((a, b) => b.words - a.words);
    if (sortBy === "shortest") return [...list].sort((a, b) => a.words - b.words);
    return list;
  }, [clauses, kw, sec, pageFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const slice = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const hlWords = kw.trim() ? extractKeywords(kw, 5) : [];

  const handleRunLab = async () => {
    if (!labQ.trim() || labLoading) return;
    setLabLoading(true);
    setLabErr(null);
    try {
      const data = await runSearchLab(docId, labQ.trim(), labK);
      setLabRes(data);
    } catch (e) {
      setLabErr(e instanceof Error ? e.message : "Search failed");
    } finally {
      setLabLoading(false);
    }
  };

  const copyClause = async (c: ClauseItem) => {
    try {
      await navigator.clipboard.writeText(`[${c.label}] ${c.heading || ""} (p.${c.page_start})\n${c.text}`);
      setCopiedId(c.chunk_id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Mode toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-0.5">
          <button
            type="button"
            onClick={() => setMode("browse")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              mode === "browse"
                ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            Browse terms
          </button>
          <button
            type="button"
            onClick={() => setMode("lab")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              mode === "lab"
                ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <FlaskConical className="h-3.5 w-3.5" />
            Smart search (instant)
          </button>
        </div>

        {mode === "browse" && (
          <span className="text-xs text-[var(--text-muted)]">
            Showing <strong className="text-[var(--text)]">{filtered.length}</strong> of{" "}
            <strong className="text-[var(--text)]">{clauses.length}</strong> sections
          </span>
        )}
      </div>

      {mode === "lab" ? (
        <div className="space-y-4">
          <div className="glass-card p-5">
            <h3 className="font-display text-base font-bold text-[var(--text)]">
              Instant Smart Search (Meaning + Exact Words)
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Finds the closest lines immediately using Hybrid RRF — works even without AI chat enabled.
            </p>
            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
              <input
                type="search"
                value={labQ}
                onChange={(e) => setLabQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleRunLab();
                }}
                placeholder="e.g. waiting period, room rent cap, cancellation refund…"
                aria-label="Search query"
                className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--emerald)] focus:outline-none"
              />
              <select
                value={labK}
                onChange={(e) => setLabK(Number(e.target.value))}
                aria-label="Top results"
                className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text)] focus:border-[var(--emerald)] focus:outline-none"
              >
                {[3, 5, 8, 10].map((k) => (
                  <option key={k} value={k}>
                    Top {k}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={labLoading || !labQ.trim()}
                onClick={handleRunLab}
                className="auth-cta-btn inline-flex h-10 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                {labLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                Search
              </button>
            </div>
            {labErr && <p className="mt-2 text-xs text-[var(--risk-high)]">{labErr}</p>}
          </div>

          {labRes && (
            <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
              <div className="glass-card p-5">
                <div className="flex items-center justify-between">
                  <h4 className="font-display text-sm font-bold text-[var(--text)]">
                    Relevance match scores
                  </h4>
                  <span className="rounded-full bg-[var(--emerald-soft)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--emerald)]">
                    top {(labRes.top_cosine * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="mt-3 h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={[...labRes.trace].reverse().map((r) => ({
                        name: `[${r.clause.label}]`,
                        cosine: r.vector_score ?? 0,
                      }))}
                      layout="vertical"
                      margin={{ left: 8, right: 16 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                      <XAxis type="number" domain={[0, 1]} tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} />
                      <YAxis type="category" dataKey="name" tick={{ fill: "var(--text-muted)", fontSize: 11 }} axisLine={false} width={68} />
                      <Tooltip
                        contentStyle={{
                          background: "var(--surface-solid)",
                          border: "1px solid var(--border-strong)",
                          borderRadius: 10,
                          color: "var(--text)",
                          fontSize: 12,
                        }}
                      />
                      <Bar dataKey="cosine" fill="#38bdf8" radius={[0, 6, 6, 0]} barSize={20} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="glass-card p-5">
                <h4 className="font-display text-sm font-bold text-[var(--text)]">
                  Best matching clauses
                </h4>
                <p className="mt-0.5 text-[11px] text-[var(--text-subtle)]">
                  Tap any Hybrid RRF tag to open that highlighted PDF page
                </p>
                <div className="mt-3 overflow-x-auto rounded-xl border border-[var(--border)]">
                  <table className="w-full text-left font-mono text-xs">
                    <thead className="bg-[var(--surface-hover)] text-[var(--text-subtle)]">
                      <tr>
                        <th className="px-3 py-2">Rank</th>
                        <th className="px-3 py-2">Meaning</th>
                        <th className="px-3 py-2">Exact word</th>
                        <th className="px-3 py-2">Best (RRF)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {labRes.trace.map((row, idx) => (
                        <tr key={row.rank}>
                          <td className="px-3 py-2 font-semibold text-[var(--text-subtle)]">
                            #{row.rank}
                          </td>
                          <td className="px-3 py-2 text-[var(--text-muted)]">
                            {labRes.vector_only[idx] ? `[${labRes.vector_only[idx].label}]` : "—"}
                          </td>
                          <td className="px-3 py-2 text-[var(--text-muted)]">
                            {labRes.bm25_only[idx] ? `[${labRes.bm25_only[idx].label}]` : "—"}
                          </td>
                          <td className="px-3 py-2">
                            <button
                              type="button"
                              onClick={() =>
                                onInspect({
                                  clause: row.clause,
                                  highlightWords: extractKeywords(labRes.query, 6),
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-md bg-[var(--emerald-soft)] px-2 py-0.5 font-semibold text-[var(--emerald)] hover:brightness-110 cursor-pointer"
                            >
                              [{row.clause.label}]
                              <span className="text-[10px] opacity-80">p.{row.clause.page_start}</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Page density chart — emerald bars */}
          {pageDensity.length > 0 && (
            <div className="glass-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[var(--text)]">
                    Sections per page
                  </h3>
                  <p className="text-[11px] text-[var(--text-subtle)]">
                    Tap any bar to show only that page&apos;s sections
                  </p>
                </div>
                {pageFilter !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setPageFilter(null);
                      setPage(1);
                    }}
                    className="rounded-full border border-emerald-500/40 bg-[var(--emerald-soft)] px-3 py-1 text-xs font-semibold text-[var(--emerald)] cursor-pointer"
                  >
                    Page {pageFilter} ✕
                  </button>
                )}
              </div>
              <div className="mt-3 h-40 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={pageDensity}
                    onClick={(state) => {
                      const lbl = state?.activeLabel;
                      if (typeof lbl === "string" && lbl.startsWith("p.")) {
                        const num = Number(lbl.slice(2));
                        if (!Number.isNaN(num)) {
                          setPageFilter((prev) => (prev === num ? null : num));
                          setPage(1);
                        }
                      }
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: "var(--text-subtle)", fontSize: 10 }}
                      axisLine={{ stroke: "var(--border)" }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: "var(--text-subtle)", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                      width={26}
                    />
                    <Tooltip
                      contentStyle={{
                        background: "var(--surface-solid)",
                        border: "1px solid var(--border-strong)",
                        borderRadius: 10,
                        color: "var(--text)",
                        fontSize: 12,
                      }}
                    />
                    <Bar
                      dataKey="clauses"
                      fill="#10b981"
                      radius={[5, 5, 0, 0]}
                      className="cursor-pointer"
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Filter toolbar */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)]" />
                <input
                  type="search"
                  value={kw}
                  onChange={(e) => {
                    setKw(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Search waiting, refund, ambulance, 48 months…"
                  aria-label="Search terms"
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--emerald)] focus:outline-none"
                />
              </div>

              <select
                value={sec}
                onChange={(e) => {
                  setSec(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by section"
                className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text)] focus:border-[var(--emerald)] focus:outline-none"
              >
                <option value="all">All sections</option>
                {sections.map((s) => (
                  <option key={s} value={s}>
                    Section {s}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "doc" | "longest" | "shortest")}
                aria-label="Sort clauses"
                className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text)] focus:border-[var(--emerald)] focus:outline-none"
              >
                <option value="doc">PDF order</option>
                <option value="longest">Longest first</option>
                <option value="shortest">Shortest first</option>
              </select>

              <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-0.5">
                <button
                  type="button"
                  onClick={() => setLayout("cards")}
                  aria-label="Card layout"
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer ${
                    layout === "cards" ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]" : "text-[var(--text-muted)]"
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLayout("table")}
                  aria-label="Table layout"
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg cursor-pointer ${
                    layout === "table" ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]" : "text-[var(--text-muted)]"
                  }`}
                >
                  <Table2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* One-tap quick keyword chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                Quick find:
              </span>
              {QUICK_TERMS.map((term) => {
                const active = kw.trim().toLowerCase() === term;
                return (
                  <button
                    key={term}
                    type="button"
                    onClick={() => {
                      setKw(active ? "" : term);
                      setPage(1);
                    }}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize transition cursor-pointer ${
                      active
                        ? "border-emerald-500/45 bg-[var(--emerald-soft)] text-[var(--emerald)]"
                        : "border-[var(--border)] bg-[var(--surface)]/70 text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
                    }`}
                  >
                    {term}
                  </button>
                );
              })}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="glass-card p-10 text-center text-sm text-[var(--text-muted)]">
              No sections match your filter.
            </div>
          ) : layout === "table" ? (
            <div className="glass-card overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--border)] bg-[var(--surface-hover)] text-[10px] uppercase tracking-wider text-[var(--text-subtle)]">
                  <tr>
                    <th className="px-4 py-3">Ref</th>
                    <th className="px-4 py-3">Heading</th>
                    <th className="px-4 py-3">Pages</th>
                    <th className="px-4 py-3">Preview</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {slice.map((c) => {
                    const isSaved = Boolean(bookmarkedIds?.has(c.chunk_id));
                    return (
                      <tr key={c.chunk_id} className="hover:bg-[var(--surface-hover)]/40">
                        <td className="px-4 py-3 font-mono font-semibold text-[var(--emerald)]">
                          [{c.label}]
                        </td>
                        <td className="max-w-[200px] truncate px-4 py-3 font-medium text-[var(--text)]">
                          {c.heading || "Untitled"}
                        </td>
                        <td className="px-4 py-3 font-mono text-[var(--text-muted)]">
                          {c.page_start === c.page_end ? c.page_start : `${c.page_start}–${c.page_end}`}
                        </td>
                        <td className="max-w-[320px] truncate px-4 py-3 text-[var(--text-muted)]">
                          {c.text}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            {onToggleBookmark && (
                              <button
                                type="button"
                                onClick={() => onToggleBookmark(c)}
                                aria-label={isSaved ? "Remove bookmark" : "Save clause"}
                                className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border cursor-pointer ${
                                  isSaved
                                    ? "border-emerald-500/40 bg-[var(--emerald-soft)] text-[var(--emerald)]"
                                    : "border-[var(--border)] text-[var(--text-subtle)] hover:text-[var(--text)]"
                                }`}
                              >
                                <Bookmark className={`h-3 w-3 ${isSaved ? "fill-current" : ""}`} />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onInspect({ clause: c, highlightWords: hlWords })}
                              className="inline-flex items-center gap-1 rounded-lg bg-[var(--emerald-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--emerald)] hover:brightness-110 cursor-pointer"
                            >
                              <Eye className="h-3 w-3" />
                              Open
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="space-y-3">
              {slice.map((c) => {
                const isSaved = Boolean(bookmarkedIds?.has(c.chunk_id));
                return (
                  <div key={c.chunk_id} className="glass-card glass-card-hover p-4 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-[var(--emerald-soft)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--emerald)]">
                          [{c.label}]
                        </span>
                        <h4 className="font-display text-sm font-bold text-[var(--text)]">
                          {c.heading || "Preamble / untitled"}
                        </h4>
                        <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-subtle)]">
                          p.{c.page_start}
                          {c.page_end !== c.page_start ? `–${c.page_end}` : ""} · {c.words} words
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => copyClause(c)}
                          title="Copy text"
                          aria-label="Copy clause text"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-subtle)] hover:text-[var(--text)] cursor-pointer"
                        >
                          {copiedId === c.chunk_id ? (
                            <Check className="h-3.5 w-3.5 text-[var(--emerald)]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                        {onToggleBookmark && (
                          <button
                            type="button"
                            onClick={() => onToggleBookmark(c)}
                            aria-label={isSaved ? "Remove from Saved" : "Save to checklist"}
                            title={isSaved ? "Saved in checklist" : "Save to checklist"}
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition cursor-pointer ${
                              isSaved
                                ? "border-emerald-500/40 bg-[var(--emerald-soft)] text-[var(--emerald)]"
                                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-subtle)] hover:text-[var(--text)]"
                            }`}
                          >
                            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onInspect({ clause: c, highlightWords: hlWords })}
                          className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--text)] hover:border-[var(--emerald)] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Inspect PDF
                        </button>
                      </div>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-muted)]">
                      <HighlightText
                        text={c.text.length > 420 ? `${c.text.slice(0, 420)}…` : c.text}
                        words={hlWords}
                      />
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 pt-1 text-xs text-[var(--text-muted)]">
              <span>
                Page <strong className="text-[var(--text)]">{safePage}</strong> of{" "}
                <strong className="text-[var(--text)]">{totalPages}</strong>
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex h-8 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 font-semibold text-[var(--text)] disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex h-8 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 font-semibold text-[var(--text)] disabled:opacity-40 cursor-pointer"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
