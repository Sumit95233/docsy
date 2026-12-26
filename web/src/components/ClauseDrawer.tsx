"use client";

import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  MessageSquare,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { pageImageUrl } from "@/lib/api";
import { triggerDownload } from "@/lib/export";
import type { DrawerTarget } from "@/lib/types";
import { HighlightText } from "./HighlightText";

export function ClauseDrawer({
  docId,
  totalPages,
  target,
  isBookmarked = false,
  onToggleBookmark,
  onClose,
  onAskAbout,
}: {
  docId: string;
  totalPages: number;
  target: DrawerTarget | null;
  isBookmarked?: boolean;
  onToggleBookmark?: () => void;
  onClose: () => void;
  onAskAbout: (question: string) => void;
}) {
  const [tab, setTab] = useState<"split" | "pdf" | "text">("split");
  const [pageNo, setPageNo] = useState(1);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (target) {
      setPageNo(target.clause.page_start);
      setCopied(false);
    }
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [target, onClose]);

  if (!target) return null;

  const { clause, highlightWords, riskItem } = target;
  const pageLabel =
    clause.page_start === clause.page_end
      ? `Page ${clause.page_start}`
      : `Pages ${clause.page_start}–${clause.page_end}`;

  const verdictStyle =
    riskItem?.verdict === "risky"
      ? "border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] text-[var(--risk-high)]"
      : riskItem?.verdict === "caution"
      ? "border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] text-[var(--risk-med)]"
      : riskItem?.verdict === "safe"
      ? "border-[var(--risk-low-border)] bg-[var(--risk-low-bg)] text-[var(--risk-low)]"
      : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        `[${clause.label}] ${clause.heading || ""} (${pageLabel})\n\n${clause.text}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={`Clause ${clause.label} inspector`}
        className="animate-slide-right relative z-10 flex h-full w-full max-w-3xl flex-col border-l border-[var(--border-strong)] bg-[var(--bg-elevated)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-[var(--primary-soft)] px-2.5 py-0.5 font-mono text-xs font-semibold text-[var(--primary)]">
                [{clause.label}]
              </span>
              <span className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-xs text-[var(--text-muted)]">
                {pageLabel}
              </span>
              <span className="text-xs text-[var(--text-subtle)]">
                {clause.words} words
              </span>
              {riskItem && (
                <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${verdictStyle}`}>
                  {riskItem.verdict.replace("_", " ")} · {riskItem.severity}
                </span>
              )}
            </div>
            <h3 className="font-display mt-2 truncate text-lg font-bold text-[var(--text)]">
              {clause.heading || `Clause ${clause.label}`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-2.5">
          <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-0.5">
            {(["split", "pdf", "text"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  tab === t
                    ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {t === "split" ? "PDF + text" : t === "pdf" ? "PDF page" : "Clause text"}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {onToggleBookmark && (
              <button
                type="button"
                onClick={onToggleBookmark}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  isBookmarked
                    ? "border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] text-[var(--risk-med)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" fill={isBookmarked ? "currentColor" : "none"} />
                {isBookmarked ? "Saved" : "Save"}
              </button>
            )}
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
            <button
              type="button"
              onClick={() =>
                triggerDownload(
                  `[${clause.label}] ${clause.heading || ""}\n${pageLabel}\n\n${clause.text}`,
                  `clause_${clause.label.replace(/\./g, "_")}.txt`,
                  "text/plain"
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              .txt
            </button>
            <button
              type="button"
              onClick={() => {
                onAskAbout(
                  `Explain the exact impact, limits, and exceptions of ${
                    riskItem ? `${riskItem.title} in ` : ""
                  }clause [${clause.label}].`
                );
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cta-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--cta-fg)] transition hover:opacity-90 cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Ask AI
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {riskItem && riskItem.summary && (
            <div className={`rounded-2xl border p-4 ${verdictStyle}`}>
              <div className="text-xs font-semibold uppercase tracking-wider opacity-85">
                Risk finding · {riskItem.title}
              </div>
              <p className="mt-1 text-sm leading-relaxed text-[var(--text)]">
                {riskItem.summary}
              </p>
            </div>
          )}

          {(tab === "split" || tab === "pdf") && (
            <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
              <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2">
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  Highlighted source PDF · page {pageNo} of {totalPages}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={pageNo <= 1}
                    onClick={() => setPageNo((p) => Math.max(1, p - 1))}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] disabled:opacity-35 cursor-pointer"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={pageNo >= totalPages}
                    onClick={() => setPageNo((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] disabled:opacity-35 cursor-pointer"
                    aria-label="Next page"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="bg-white/95 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={pageImageUrl(docId, pageNo, highlightWords, 1.65)}
                  alt={`PDF page ${pageNo} highlighting clause ${clause.label}`}
                  className="mx-auto w-full rounded-lg object-contain"
                />
              </div>
            </div>
          )}

          {(tab === "split" || tab === "text") && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                Extracted clause text
              </div>
              <div className="text-sm leading-7 text-[var(--text)]">
                <HighlightText text={clause.text} words={highlightWords} />
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
