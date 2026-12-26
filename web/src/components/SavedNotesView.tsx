"use client";

import { Bookmark, Download, Eye, MessageSquare, Trash2 } from "lucide-react";
import { triggerDownload } from "@/lib/export";
import type { BookmarkItem, DrawerTarget } from "@/lib/types";

export function SavedNotesView({
  bookmarks,
  onUpdateNote,
  onRemove,
  onInspect,
  onAsk,
}: {
  bookmarks: BookmarkItem[];
  onUpdateNote: (docId: string, chunkId: string, note: string) => void;
  onRemove: (docId: string, chunkId: string) => void;
  onInspect: (target: DrawerTarget) => void;
  onAsk: (q: string) => void;
}) {
  const exportChecklist = () => {
    const lines = [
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
    ];
    triggerDownload(lines.join("\n"), "docsy_review_checklist.md", "text/markdown");
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--text)]">
            Bookmarked clauses &amp; notes
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Save clauses to question or negotiate before you sign — stored safely in your browser.
          </p>
        </div>
        {bookmarks.length > 0 && (
          <button
            type="button"
            onClick={exportChecklist}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#e0b464] to-[#c8963e] px-4 py-2 text-xs font-semibold text-[#09090b] shadow-md shadow-amber-500/15 hover:brightness-110 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export checklist (.md)
          </button>
        )}
      </div>

      {bookmarks.length === 0 ? (
        <div className="glass-card p-10 text-center">
          <Bookmark className="mx-auto h-10 w-10 text-[var(--primary)]/70" />
          <h3 className="font-display mt-3 text-base font-bold text-[var(--text)]">
            No bookmarked clauses yet
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
            Open any clause in the <strong>Clause Inspector</strong> or <strong>Clauses</strong> tab and hit the bookmark icon to save it here with your own review notes.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {bookmarks.map((b) => (
            <div key={`${b.doc_id}:${b.clause.chunk_id}`} className="glass-card p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-[var(--primary-soft)] px-2 py-0.5 font-mono text-xs font-semibold text-[var(--primary)]">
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
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--primary)] cursor-pointer"
                  >
                    <Eye className="h-3 w-3" />
                    Inspect
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onAsk(`Explain clause [${b.clause.label}] in plain language, including exceptions.`)
                    }
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-[var(--primary)] hover:bg-[var(--primary-soft)] cursor-pointer"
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
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
