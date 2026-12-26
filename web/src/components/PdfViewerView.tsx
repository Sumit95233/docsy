"use client";

import {
  ChevronLeft,
  ChevronRight,
  Eye,
  MessageSquare,
  Search,
} from "lucide-react";
import { useMemo, useState } from "react";
import { pageImageUrl } from "@/lib/api";
import { extractKeywords, findClauseForRef } from "@/lib/export";
import type { ClauseItem, DrawerTarget, RiskReport } from "@/lib/types";

export function PdfViewerView({
  docId,
  filename,
  totalPages,
  skippedPages,
  clauses,
  risk,
  onInspect,
  onAsk,
}: {
  docId: string;
  filename: string;
  totalPages: number;
  skippedPages: number[];
  clauses: ClauseItem[];
  risk: RiskReport | null;
  onInspect: (target: DrawerTarget) => void;
  onAsk: (q: string) => void;
}) {
  const [pageNo, setPageNo] = useState(1);
  const [hlQuery, setHlQuery] = useState("");
  const [zoom, setZoom] = useState<number>(1.55);

  const hlTerms = useMemo(
    () => (hlQuery.trim() ? extractKeywords(hlQuery, 6) : []),
    [hlQuery]
  );

  const pageClauses = useMemo(
    () => clauses.filter((c) => c.page_start <= pageNo && c.page_end >= pageNo),
    [clauses, pageNo]
  );

  const pageRisks = useMemo(() => {
    if (!risk?.ready) return [];
    return risk.items.filter((it) => {
      const m = findClauseForRef(clauses, it.clause);
      return m !== null && m.page_start <= pageNo && m.page_end >= pageNo;
    });
  }, [risk, clauses, pageNo]);

  const isSkipped = skippedPages.includes(pageNo);

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Navigation toolbar */}
      <div className="glass-card flex flex-wrap items-center gap-3 p-3.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={pageNo <= 1}
            onClick={() => setPageNo((p) => Math.max(1, p - 1))}
            aria-label="Previous page"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] disabled:opacity-35 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <input
            type="number"
            min={1}
            max={totalPages}
            value={pageNo}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (!Number.isNaN(v)) setPageNo(Math.max(1, Math.min(totalPages, v)));
            }}
            aria-label="Page number"
            className="h-9 w-16 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-center font-mono text-sm font-semibold text-[var(--text)] focus:border-[var(--primary)] focus:outline-none"
          />
          <span className="text-xs text-[var(--text-subtle)]">/ {totalPages}</span>
          <button
            type="button"
            disabled={pageNo >= totalPages}
            onClick={() => setPageNo((p) => Math.min(totalPages, p + 1))}
            aria-label="Next page"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] disabled:opacity-35 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-subtle)]" />
          <input
            type="search"
            value={hlQuery}
            onChange={(e) => setHlQuery(e.target.value)}
            placeholder="Highlight terms on page (e.g. waiting period, 48 months)…"
            aria-label="Highlight terms on PDF page"
            className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] pl-9 pr-3 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--primary)] focus:outline-none"
          />
        </div>

        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-0.5">
          {[
            { label: "Standard", value: 1.55 },
            { label: "Sharp", value: 2.0 },
            { label: "Zoom", value: 2.4 },
          ].map((z) => (
            <button
              key={z.label}
              type="button"
              onClick={() => setZoom(z.value)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                zoom === z.value
                  ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              {z.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main split */}
      <div className="grid gap-4 lg:grid-cols-[1.65fr_1fr]">
        <div className="glass-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2 text-xs text-[var(--text-muted)]">
            <span className="truncate font-medium">
              {filename} — page {pageNo} of {totalPages}
            </span>
            {isSkipped && (
              <span className="rounded-full border border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--risk-med)]">
                Skipped from index
              </span>
            )}
          </div>
          <div className="overflow-auto bg-white/95 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pageImageUrl(docId, pageNo, hlTerms, zoom)}
              alt={`Rendered page ${pageNo} of ${filename}`}
              className="mx-auto w-full rounded-lg shadow-sm"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="glass-card p-4">
            <h3 className="font-display text-sm font-bold text-[var(--text)]">
              Clauses on page {pageNo} ({pageClauses.length})
            </h3>
            {pageClauses.length === 0 ? (
              <p className="mt-2 text-xs text-[var(--text-subtle)]">
                No indexed clauses on this page (cover page, rate table, or skipped).
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {pageClauses.map((c) => (
                  <div
                    key={c.chunk_id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/45 p-3"
                  >
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[var(--primary-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--primary)]">
                        [{c.label}]
                      </span>
                      <span className="truncate text-xs font-semibold text-[var(--text)]">
                        {c.heading || "Untitled"}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
                      {c.text}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onInspect({ clause: c, highlightWords: hlTerms })}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--surface)] px-2 py-1 text-[11px] font-semibold text-[var(--text)] hover:text-[var(--primary)] cursor-pointer"
                      >
                        <Eye className="h-3 w-3" />
                        Inspect
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onAsk(
                            `Summarize clause [${c.label}] (${c.heading || "clause"}) in plain language.`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[var(--primary)] hover:bg-[var(--primary-soft)] cursor-pointer"
                      >
                        <MessageSquare className="h-3 w-3" />
                        Ask AI
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {pageRisks.length > 0 && (
            <div className="glass-card p-4">
              <h3 className="font-display text-sm font-bold text-[var(--text)]">
                Risk flags on page {pageNo}
              </h3>
              <div className="mt-3 space-y-2">
                {pageRisks.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] p-3"
                  >
                    <div className="text-xs font-bold text-[var(--text)]">{r.title}</div>
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">{r.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
