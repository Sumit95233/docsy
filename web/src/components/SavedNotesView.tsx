"use client";

import { Bookmark, Check, Copy, Download, Eye, MessageSquare, Search, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { triggerDownload } from "@/lib/export";
import type { BookmarkItem, DrawerTarget } from "@/lib/types";

export function SavedNotesView({
  bookmarks,
  onUpdateNote,
  onRemove,
  onClearAll,
  onInspect,
  onAsk,
}: {
  bookmarks: BookmarkItem[];
  onUpdateNote: (docId: string, chunkId: string, note: string) => void;
  onRemove: (docId: string, chunkId: string) => void;
  onClearAll?: () => void;
  onInspect: (target: DrawerTarget) => void;
  onAsk: (q: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const buildMarkdown = () =>
    [
      "# DocSy Review & Negotiation Checklist",
      `_Exported ${new Date().toISOString().slice(0, 16).replace("T", " ")}_`,
      "",
      ...bookmarks.map(
        (b, i) =>
          `## ${i + 1}. [${b.clause.label}] ${b.clause.heading || "Clause"} (${b.filename}, p.${b.clause.page_start})\n` +
          `${b.note ? `> **My note:** ${b.note}\n\n` : ""}` +
          `${b.clause.text.slice(0, 500)}${b.clause.text.length > 500 ? "…" : ""}\n`
      ),
      "_AI-assisted reading notes. Not legal advice._",
    ].join("\n");

  const exportChecklist = () => {
    triggerDownload(buildMarkdown(), "docsy_review_checklist.md", "text/markdown");
  };

  const copyChecklist = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdown());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return bookmarks;
    return bookmarks.filter((b) =>
      `${b.filename} ${b.clause.label} ${b.clause.heading || ""} ${b.clause.text} ${b.note}`
        .toLowerCase()
        .includes(q)
    );
  }, [bookmarks, query]);

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--text)]">
            Bookmarked clauses &amp; notes
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Save clauses to question or negotiate before you sign — stored locally in your browser.
          </p>
        </div>
        {bookmarks.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={copyChecklist}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--text)] cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[var(--emerald)]" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
            <button
              type="button"
              onClick={exportChecklist}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--cta-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--cta-fg)] transition hover:opacity-90 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Export (.md)
            </button>
            {onClearAll && (
              <button
                type="button"
                onClick={() => {
                  if (confirmClear) {
                    onClearAll();
                    setConfirmClear(false);
                  } else {
                    setConfirmClear(true);
                    setTimeout(() => setConfirmClear(false), 3500);
                  }
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
                  confirmClear
                    ? "border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] text-[var(--risk-high)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-subtle)] hover:border-[var(--risk-high-border)] hover:text-[var(--risk-high)]"
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {confirmClear ? "Confirm clear?" : "Clear all"}
              </button>
            )}
          </div>
        )}
      </div>

      {bookmarks.length > 0 && (
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-subtle)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter saved clauses, filenames, or notes…"
            className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-8 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--text)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--text-subtle)] hover:text-[var(--text)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {bookmarks.length === 0 ? (
        <div className="glass-card p-10 text-center">
          <Bookmark className="mx-auto h-10 w-10 text-[var(--text-subtle)]" />
          <h3 className="font-display mt-3 text-base font-bold text-[var(--text)]">
            No bookmarked clauses yet
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
            Open any clause in the <strong>Clause Inspector</strong> or <strong>Clauses</strong> tab and hit the bookmark icon to save it here with your own review notes.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card p-8 text-center text-xs text-[var(--text-muted)]">
          No saved clauses match &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => (
            <div key={`${b.doc_id}:${b.clause.chunk_id}`} className="glass-card p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-[var(--primary-soft)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--text)]">
                    [{b.clause.label}]
                  </span>
                  <h4 className="font-display text-sm font-bold text-[var(--text)]">
                    {b.clause.heading || "Untitled clause"}
                  </h4>
                  <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-subtle)]">
                    {b.filename} · p.{b.clause.page_start}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onInspect({ clause: b.clause, highlightWords: [] })}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--text)] cursor-pointer"
                  >
                    <Eye className="h-3 w-3" />
                    Inspect
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAsk(`Explain clause [${b.clause.label}] in plain language, including exceptions.`)
                    }
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-[var(--emerald)] hover:bg-[var(--emerald-soft)] cursor-pointer"
                  >
                    <MessageSquare className="h-3 w-3" />
                    Ask AI
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(b.doc_id, b.clause.chunk_id)}
                    aria-label="Remove bookmark"
                    className="rounded-lg p-1.5 text-[var(--text-subtle)] hover:bg-[var(--risk-high-bg)] hover:text-[var(--risk-high)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <p className="line-clamp-3 text-xs leading-relaxed text-[var(--text-muted)]">
                {b.clause.text}
              </p>

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                  Your review note
                </label>
                <textarea
                  rows={2}
                  value={b.note}
                  onChange={(e) => onUpdateNote(b.doc_id, b.clause.chunk_id, e.target.value)}
                  placeholder="e.g. Confirm with agent if this cap applies to ICU too…"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--text)] focus:outline-none"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
