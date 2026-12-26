"use client";

import {
  AlertCircle,
  CheckCircle2,
  GitCompareArrows,
  Loader2,
  MinusCircle,
  Upload,
} from "lucide-react";
import { useRef, useState } from "react";
import { compareWithPdf } from "@/lib/api";
import type { CompareResponse } from "@/lib/types";

export function CompareView({
  docId,
  filename,
}: {
  docId: string;
  filename: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CompareResponse | null>(null);
  const [filter, setFilter] = useState<"all" | "both" | "only_a" | "only_b">("all");

  const runCompare = async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      const data = await compareWithPdf(docId, file);
      setResult(data);
      setFilter("all");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Comparison failed.");
    } finally {
      setLoading(false);
    }
  };

  const rows = result
    ? result.matrix.filter((r) => filter === "all" || r.status === filter)
    : [];

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="glass-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
              <GitCompareArrows className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text)]">
                Compare two documents
              </h2>
              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                Upload a second policy or contract to diff 16 key topics side-by-side against{" "}
                <strong className="text-[var(--text)]">{filename}</strong> · zero AI cost.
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
            }}
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#e0b464] to-[#c8963e] px-4 py-2 text-xs font-semibold text-[#09090b] shadow-lg shadow-amber-500/15 hover:brightness-110 disabled:opacity-60 cursor-pointer"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {result ? "Compare another PDF" : "Upload Doc B (.pdf)"}
          </button>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] px-3.5 py-2.5 text-xs text-[var(--risk-high)]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {!result && !loading && (
        <div className="glass-card p-10 text-center">
          <GitCompareArrows className="mx-auto h-10 w-10 text-[var(--primary)]/70" />
          <h3 className="font-display mt-3 text-base font-bold text-[var(--text)]">
            Side-by-side contract &amp; policy diff
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
            Compare waiting periods, room rent caps, co-payments, deductibles, maternity limits, free-look periods, cancellation penalties, and notice rules instantly — without calling any LLM.
          </p>
        </div>
      )}

      {result && (
        <>
          {/* Summary cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="glass-card p-4">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                Doc A (active)
              </div>
              <div className="mt-1 truncate text-sm font-bold text-[var(--text)]">
                {result.doc_a.filename}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                {result.doc_a.pages}p · {result.doc_a.clauses} clauses
              </div>
            </div>
            <div className="glass-card p-4">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                Doc B (uploaded)
              </div>
              <div className="mt-1 truncate text-sm font-bold text-[var(--text)]">
                {result.doc_b.filename}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                {result.doc_b.pages}p · {result.doc_b.clauses} clauses
              </div>
            </div>
            <div className="glass-card p-4">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                Shared topics
              </div>
              <div className="font-display mt-1 text-2xl font-extrabold text-[var(--risk-low)]">
                {result.summary.both}
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">Present in both PDFs</div>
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

          {/* Filter pills */}
          <div className="inline-flex flex-wrap rounded-xl border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs font-semibold">
            {(
              [
                { id: "all", label: `All (${result.summary.total_compared})` },
                { id: "both", label: `In both (${result.summary.both})` },
                { id: "only_a", label: `Only Doc A (${result.summary.only_a})` },
                { id: "only_b", label: `Only Doc B (${result.summary.only_b})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                  filter === opt.id ? "bg-[var(--primary)] text-white" : "text-[var(--text-muted)]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Matrix table */}
          <div className="space-y-3">
            {rows.map((row) => (
              <div key={row.id} className="glass-card p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display text-sm font-bold text-[var(--text)]">{row.title}</h4>
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      row.status === "both"
                        ? "border-[var(--risk-low-border)] bg-[var(--risk-low-bg)] text-[var(--risk-low)]"
                        : row.status === "only_a"
                        ? "border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] text-[var(--risk-med)]"
                        : "border-[var(--risk-med-border)] bg-[var(--primary-soft)] text-[var(--primary)]"
                    }`}
                  >
                    {row.status === "both" ? "In both" : row.status === "only_a" ? "Only Doc A" : "Only Doc B"}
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
                                  className="rounded-md bg-[var(--primary-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--primary)]"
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
            ))}
          </div>
        </>
      )}
    </div>
  );
}
