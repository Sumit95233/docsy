"use client";

import {
  AlertCircle,
  CheckCircle2,
  Download,
  GitCompareArrows,
  Loader2,
  MinusCircle,
  RotateCcw,
  Search,
  Sparkles,
  Upload,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { compareWithPdf, compareWithSample } from "@/lib/api";
import { triggerDownload } from "@/lib/export";
import type { CompareResponse } from "@/lib/types";

export function CompareView({
  docId,
  filename,
  autoCompareSample = false,
  onAutoCompareDone,
}: {
  docId: string;
  filename: string;
  autoCompareSample?: boolean;
  onAutoCompareDone?: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CompareResponse | null>(null);
  const [filter, setFilter] = useState<"all" | "diffs" | "both" | "only_a" | "only_b">("all");
  const [query, setQuery] = useState("");

  const runCompare = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Please select a valid .pdf file to compare.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await compareWithPdf(docId, file);
      setResult(data);
      setFilter("all");
      setQuery("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Comparison failed.");
    } finally {
      setLoading(false);
    }
  };

  const runSampleCompare = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await compareWithSample(docId);
      setResult(data);
      setFilter("all");
      setQuery("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sample comparison failed.");
    } finally {
      setLoading(false);
    }
  }, [docId]);

  useEffect(() => {
    if (autoCompareSample && !result && !loading) {
      onAutoCompareDone?.();
      runSampleCompare();
    }
  }, [autoCompareSample, result, loading, onAutoCompareDone, runSampleCompare]);

  const exportDiff = () => {
    if (!result) return;
    const lines = [
      `# DocSy Comparison Report`,
      `**Doc A:** ${result.doc_a.filename} (${result.doc_a.pages}p, ${result.doc_a.clauses} clauses)`,
      `**Doc B:** ${result.doc_b.filename} (${result.doc_b.pages}p, ${result.doc_b.clauses} clauses)`,
      `**Shared:** ${result.summary.both} · **Only A:** ${result.summary.only_a} · **Only B:** ${result.summary.only_b}`,
      "",
      "| Topic | Status | Doc A | Doc B |",
      "| --- | --- | --- | --- |",
      ...result.matrix.map(
        (r) =>
          `| ${r.title} | ${r.status} | ${r.doc_a.present ? `${r.doc_a.count} hit(s)${r.doc_a.page ? `, p.${r.doc_a.page}` : ""}` : "—"} | ${r.doc_b.present ? `${r.doc_b.count} hit(s)${r.doc_b.page ? `, p.${r.doc_b.page}` : ""}` : "—"} |`
      ),
      "",
      "_AI-assisted comparison. Not legal advice._",
    ];
    triggerDownload(lines.join("\n"), "docsy_comparison.md", "text/markdown");
  };

  const matchPct = result
    ? Math.round((result.summary.both / Math.max(result.summary.total_compared, 1)) * 100)
    : 0;

  const rows = useMemo(() => {
    if (!result) return [];
    const needle = query.trim().toLowerCase();
    return result.matrix
      .filter((r) => {
        if (filter === "all") return true;
        if (filter === "diffs") return r.status !== "both";
        return r.status === filter;
      })
      .filter(
        (r) =>
          !needle ||
          `${r.title} ${r.doc_a.snippet} ${r.doc_b.snippet}`.toLowerCase().includes(needle)
      );
  }, [result, filter, query]);

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header panel */}
      <div className="glass-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--emerald-soft)] text-[var(--emerald)]">
              <GitCompareArrows className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text)]">
                Compare two PDFs
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Put a 2nd PDF side-by-side with{" "}
                <strong className="text-[var(--text)]">{filename}</strong> to spot missing or stricter rules.
              </p>
            </div>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) runCompare(f);
              e.target.value = "";
            }}
          />
          <div className="flex flex-wrap items-center gap-2">
            {result && (
              <>
                <button
                  type="button"
                  onClick={exportDiff}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--text)] hover:border-[var(--emerald)] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export diff (.md)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setError(null);
                    setQuery("");
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </>
            )}
            <button
              type="button"
              disabled={loading}
              onClick={runSampleCompare}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-[var(--emerald-soft)] px-3.5 text-xs font-semibold text-[var(--emerald)] transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Try sample Plan B
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => fileRef.current?.click()}
              className="auth-cta-btn inline-flex h-9 items-center gap-2 rounded-xl px-4 text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              {result ? "Swap 2nd PDF" : "Upload 2nd PDF"}
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] px-3.5 py-2.5 text-xs text-[var(--risk-high)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Comet-glow VS dropzone when no 2nd PDF uploaded */}
      {!result && !loading && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) runCompare(f);
          }}
          onClick={() => fileRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") fileRef.current?.click();
          }}
          className={`command-dropbar flex cursor-pointer flex-col items-center justify-center gap-6 rounded-2xl p-8 text-center transition sm:flex-row sm:gap-10 ${
            dragging ? "scale-[1.01] ring-4 ring-emerald-500/25" : ""
          }`}
        >
          <div className="w-full max-w-[200px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/90 p-3.5 text-left shadow-md">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--emerald)]">
              Doc A · Ready
            </div>
            <div className="mt-1 truncate text-xs font-bold text-[var(--text)]">{filename}</div>
          </div>

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-emerald-500/35 bg-[var(--emerald-soft)] font-mono text-xs font-extrabold text-[var(--emerald)] shadow-[0_0_24px_rgba(16,185,129,0.28)]">
            VS
          </div>

          <div className="w-full max-w-[240px] space-y-2.5 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-hover)]/50 p-3.5 text-center transition group-hover:border-emerald-500/50">
            <div>
              <Upload className="mx-auto h-5 w-5 text-[var(--emerald)]" />
              <div className="mt-1 text-xs font-bold text-[var(--text)]">
                {dragging ? "Release to compare!" : "Drop 2nd PDF here"}
              </div>
              <div className="text-[10.5px] text-[var(--text-subtle)]">or click to browse</div>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={(e) => {
                e.stopPropagation();
                runSampleCompare();
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-500/40 bg-[var(--emerald-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--emerald)] transition hover:brightness-110 cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="h-3 w-3" />
              Use sample Plan B
            </button>
          </div>
        </div>
      )}

      {loading && (
        <div className="glass-card flex flex-col items-center justify-center gap-3 p-12 text-center">
          <Loader2 className="h-7 w-7 animate-spin text-[var(--emerald)]" />
          <div className="text-sm font-semibold text-[var(--text)]">
            Comparing clauses side-by-side…
          </div>
          <p className="text-xs text-[var(--text-subtle)]">
            Matching caps, waiting periods, exclusions, penalties, and key numbers.
          </p>
        </div>
      )}

      {result && (
        <>
          {/* Visual Match Meter + Side-by-side Stats */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="glass-card p-4">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                Doc A (active)
              </div>
              <div className="mt-1 truncate text-sm font-bold text-[var(--text)]">
                {result.doc_a.filename}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                {result.doc_a.pages}p · {result.doc_a.clauses} sections
              </div>
            </div>
            <div className="glass-card p-4">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--emerald)]">
                Doc B (compared)
              </div>
              <div className="mt-1 truncate text-sm font-bold text-[var(--text)]">
                {result.doc_b.filename}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                {result.doc_b.pages}p · {result.doc_b.clauses} sections
              </div>
            </div>
            <div className="glass-card p-4">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                Overlap match
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-display text-2xl font-extrabold text-[var(--emerald)]">
                  {matchPct}%
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {result.summary.both} shared
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--border)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-400 transition-all duration-700"
                  style={{ width: `${matchPct}%` }}
                />
              </div>
            </div>
            <div className="glass-card p-4">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                Differences
              </div>
              <div className="font-display mt-1 text-2xl font-extrabold text-[var(--risk-med)]">
                {result.summary.only_a + result.summary.only_b}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                {result.summary.only_a} only A · {result.summary.only_b} only B
              </div>
            </div>
          </div>

          {/* Filter pills + search */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex flex-wrap rounded-xl border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs font-semibold">
              {(
                [
                  { id: "all", label: `All (${result.summary.total_compared})` },
                  { id: "diffs", label: `Only diffs (${result.summary.only_a + result.summary.only_b})` },
                  { id: "both", label: `In both (${result.summary.both})` },
                  { id: "only_a", label: `Only A (${result.summary.only_a})` },
                  { id: "only_b", label: `Only B (${result.summary.only_b})` },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilter(opt.id)}
                  className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                    filter === opt.id ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]" : "text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-subtle)]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search compared topics…"
                className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--emerald)] focus:outline-none"
              />
            </div>
          </div>

          {rows.length === 0 ? (
            <div className="glass-card p-8 text-center text-xs text-[var(--text-muted)]">
              No comparison rows match your current filter.
            </div>
          ) : (
            <div className="space-y-3">
              {rows.map((row) => {
                const borderColor =
                  row.status === "both" ? "#10b981" : row.status === "only_a" ? "#f59e0b" : "#38bdf8";
                return (
                  <div
                    key={row.id}
                    className="glass-card p-4"
                    style={{ borderLeftWidth: 4, borderLeftColor: borderColor }}
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-display text-sm font-bold text-[var(--text)]">
                        {row.title}
                      </h4>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                          row.status === "both"
                            ? "border-[var(--risk-low-border)] bg-[var(--risk-low-bg)] text-[var(--risk-low)]"
                            : row.status === "only_a"
                              ? "border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] text-[var(--risk-med)]"
                              : "tone-sky-pill"
                        }`}
                      >
                        {row.status === "both"
                          ? "In both"
                          : row.status === "only_a"
                            ? "Only Doc A"
                            : "Only Doc B"}
                      </span>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      {[
                        { label: result.doc_a.filename, side: row.doc_a },
                        { label: result.doc_b.filename, side: row.doc_b },
                      ].map((col, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/45 p-3"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="truncate font-semibold text-[var(--text-muted)]">
                              {col.label}
                            </span>
                            {col.side.present ? (
                              <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[var(--risk-low)]">
                                <CheckCircle2 className="h-3 w-3" /> [{col.side.clause}] p.{col.side.page}
                              </span>
                            ) : (
                              <span className="inline-flex shrink-0 items-center gap-1 text-[var(--text-subtle)]">
                                <MinusCircle className="h-3 w-3" /> Not found
                              </span>
                            )}
                          </div>
                          {col.side.present && (
                            <>
                              {col.side.numbers.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  {col.side.numbers.map((n) => (
                                    <span
                                      key={n}
                                      className="rounded-md bg-[var(--emerald-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--emerald)]"
                                    >
                                      {n}
                                    </span>
                                  ))}
                                </div>
                              )}
                              <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                                {col.side.snippet}
                              </p>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
