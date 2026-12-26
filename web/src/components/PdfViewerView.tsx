"use client";

import {
  AlertTriangle,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  Loader2,
  MessageSquare,
  Search,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { pageImageUrl } from "@/lib/api";
import { extractKeywords, findClauseForRef } from "@/lib/export";
import type { ClauseItem, DrawerTarget, RiskReport } from "@/lib/types";

const HL_PRESETS = ["waiting", "cap", "excluded", "penalty", "refund"];

export function PdfViewerView({
  docId,
  filename,
  totalPages,
  skippedPages,
  clauses,
  risk,
  bookmarkedIds,
  onToggleBookmark,
  onInspect,
  onAsk,
}: {
  docId: string;
  filename: string;
  totalPages: number;
  skippedPages: number[];
  clauses: ClauseItem[];
  risk: RiskReport | null;
  bookmarkedIds?: Set<string>;
  onToggleBookmark?: (clause: ClauseItem) => void;
  onInspect: (target: DrawerTarget) => void;
  onAsk: (q: string) => void;
}) {
  const [pageNo, setPageNo] = useState(1);
  const [hlQuery, setHlQuery] = useState("");
  const [zoom, setZoom] = useState<number>(1.55);
  const [imgLoading, setImgLoading] = useState(true);

  const hlTerms = useMemo(
    () => (hlQuery.trim() ? extractKeywords(hlQuery, 6) : []),
    [hlQuery]
  );

  const imgUrl = useMemo(
    () => pageImageUrl(docId, pageNo, hlTerms, zoom),
    [docId, pageNo, hlTerms, zoom]
  );

  useEffect(() => {
    setImgLoading(true);
  }, [imgUrl]);

  // Silently prefetch adjacent pages (page ± 1) so flipping feels instant
  useEffect(() => {
    const preload = (p: number) => {
      if (p < 1 || p > totalPages) return;
      const img = new window.Image();
      img.src = pageImageUrl(docId, p, hlTerms, zoom);
    };
    const timer = window.setTimeout(() => {
      preload(pageNo + 1);
      preload(pageNo - 1);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [docId, pageNo, totalPages, hlTerms, zoom]);

  // Smooth keyboard ArrowLeft / ArrowRight flipping
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft") setPageNo((p) => Math.max(1, p - 1));
      if (e.key === "ArrowRight") setPageNo((p) => Math.min(totalPages, p + 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [totalPages]);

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

  // Unique pages with risky/caution flags for quick jumping
  const flaggedPages = useMemo(() => {
    if (!risk?.ready) return [];
    const seen = new Set<number>();
    const list: { page: number; label: string; risky: boolean }[] = [];
    for (const it of risk.items) {
      if (it.verdict !== "risky" && it.verdict !== "caution") continue;
      const m = findClauseForRef(clauses, it.clause);
      if (m && !seen.has(m.page_start)) {
        seen.add(m.page_start);
        list.push({ page: m.page_start, label: it.title.split(" ")[0], risky: it.verdict === "risky" });
      }
    }
    return list.sort((a, b) => a.page - b.page);
  }, [risk, clauses]);

  const isSkipped = skippedPages.includes(pageNo);

  return (
    <div className="space-y-4 animate-fade-up">
      {/* Navigation toolbar */}
      <div className="glass-card space-y-2.5 p-3.5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={pageNo <= 1}
              onClick={() => setPageNo((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--emerald)] disabled:opacity-35 cursor-pointer"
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
              className="h-9 w-16 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-center font-mono text-sm font-semibold text-[var(--text)] focus:border-[var(--emerald)] focus:outline-none"
            />
            <span className="text-xs text-[var(--text-subtle)]">/ {totalPages}</span>
            <button
              type="button"
              disabled={pageNo >= totalPages}
              onClick={() => setPageNo((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--emerald)] disabled:opacity-35 cursor-pointer"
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
              placeholder="Highlight words on page (e.g. waiting period, 48 months)…"
              aria-label="Highlight terms on PDF page"
              className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] pl-9 pr-3 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--emerald)] focus:outline-none"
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

        {/* Highlight presets + quick jump to flagged pages */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
              Highlight:
            </span>
            {HL_PRESETS.map((term) => {
              const active = hlQuery.trim().toLowerCase() === term;
              return (
                <button
                  key={term}
                  type="button"
                  onClick={() => setHlQuery(active ? "" : term)}
                  className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium capitalize transition cursor-pointer ${
                    active
                      ? "border-amber-400/50 bg-amber-400/20 text-[var(--risk-med)]"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {term}
                </button>
              );
            })}
          </div>

          {flaggedPages.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[var(--risk-high)]">
                <AlertTriangle className="h-3 w-3" />
                Jump:
              </span>
              {flaggedPages.map((fp) => (
                <button
                  key={fp.page}
                  type="button"
                  onClick={() => setPageNo(fp.page)}
                  className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold transition cursor-pointer ${
                    pageNo === fp.page
                      ? "bg-[var(--cta-bg)] text-[var(--cta-fg)] border-transparent"
                      : fp.risky
                        ? "border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] text-[var(--risk-high)]"
                        : "border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] text-[var(--risk-med)]"
                  }`}
                >
                  p.{fp.page}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main split */}
      <div className="grid gap-4 lg:grid-cols-[1.65fr_1fr]">
        <div className="glass-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-4 py-2 text-xs text-[var(--text-muted)]">
            <span className="truncate font-medium">
              {filename} — page {pageNo} of {totalPages}{" "}
              <span className="hidden text-[10px] text-[var(--text-subtle)] sm:inline">
                (use ← / → keys)
              </span>
            </span>
            <div className="flex items-center gap-2">
              {isSkipped && (
                <span className="rounded-full border border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--risk-med)]">
                  Skipped
                </span>
              )}
              <a
                href={imgUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold text-[var(--emerald)] hover:bg-[var(--emerald-soft)]"
              >
                <ExternalLink className="h-3 w-3" />
                Open
              </a>
            </div>
          </div>
          <div className="relative min-h-[360px] overflow-auto bg-white/95 p-3">
            {imgLoading && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/65 backdrop-blur-[2px]">
                <div className="flex items-center gap-2 rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
                  Rendering page {pageNo}…
                </div>
              </div>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imgUrl}
              onLoad={() => setImgLoading(false)}
              onError={() => setImgLoading(false)}
              alt={`Rendered page ${pageNo} of ${filename}`}
              className="mx-auto w-full rounded-lg shadow-sm"
            />
          </div>
        </div>

        <div className="space-y-4">
          <div className="glass-card p-4">
            <h3 className="font-display text-sm font-bold text-[var(--text)]">
              Sections on page {pageNo} ({pageClauses.length})
            </h3>
            {pageClauses.length === 0 ? (
              <p className="mt-2 text-xs text-[var(--text-subtle)]">
                No indexed sections on this page (cover page, table, or skipped).
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {pageClauses.map((c) => {
                  const isSaved = Boolean(bookmarkedIds?.has(c.chunk_id));
                  return (
                    <div
                      key={c.chunk_id}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/45 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="shrink-0 rounded bg-[var(--emerald-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--emerald)]">
                            [{c.label}]
                          </span>
                          <span className="truncate text-xs font-semibold text-[var(--text)]">
                            {c.heading || "Untitled"}
                          </span>
                        </div>
                        {onToggleBookmark && (
                          <button
                            type="button"
                            onClick={() => onToggleBookmark(c)}
                            aria-label={isSaved ? "Remove bookmark" : "Save clause"}
                            className={`rounded-lg p-1 cursor-pointer ${
                              isSaved
                                ? "text-[var(--emerald)]"
                                : "text-[var(--text-subtle)] hover:text-[var(--text)]"
                            }`}
                          >
                            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`} />
                          </button>
                        )}
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[var(--text-muted)]">
                        {c.text}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onInspect({ clause: c, highlightWords: hlTerms })}
                          className="inline-flex items-center gap-1 rounded-lg bg-[var(--surface)] px-2 py-1 text-[11px] font-semibold text-[var(--text)] hover:text-[var(--emerald)] cursor-pointer"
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
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[var(--emerald)] hover:bg-[var(--emerald-soft)] cursor-pointer"
                        >
                          <MessageSquare className="h-3 w-3" />
                          Ask AI
                        </button>
                      </div>
                    </div>
                  );
                })}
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
