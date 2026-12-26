"use client";

import {
  Bookmark,
  Check,
  CheckSquare,
  Copy,
  Download,
  Eye,
  MessageSquare,
  Plus,
  Search,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { triggerDownload } from "@/lib/export";
import type { BookmarkItem, DrawerTarget } from "@/lib/types";

const CHECKLIST_TEMPLATES: { id: string; title: string; items: string[] }[] = [
  {
    id: "insurance",
    title: "Health Insurance Checklist",
    items: [
      "Confirm room rent cap & whether ICU has a separate limit",
      "Check waiting periods for pre-existing conditions & surgeries",
      "Verify co-pay %, deductible, and non-medical consumables",
    ],
  },
  {
    id: "lease",
    title: "Rental Lease Checklist",
    items: [
      "Confirm exact security deposit refund timeline after handover",
      "Verify lock-in period, notice duration & painting deductions",
      "Check yearly rent hike percentage before signing",
    ],
  },
  {
    id: "loan",
    title: "Loan Agreement Checklist",
    items: [
      "Ask about foreclosure / early repayment penalty %",
      "Confirm fixed vs floating interest rate reset rules",
      "Verify processing fees, late EMI penalty & bounce charges",
    ],
  },
];

export function SavedNotesView({
  bookmarks,
  onAddCustom,
  onToggleDone,
  onUpdateNote,
  onRemove,
  onClearAll,
  onInspect,
  onAsk,
}: {
  bookmarks: BookmarkItem[];
  onAddCustom?: (title: string, label?: string, silent?: boolean) => void;
  onToggleDone?: (docId: string, chunkId: string) => void;
  onUpdateNote: (docId: string, chunkId: string, note: string) => void;
  onRemove: (docId: string, chunkId: string) => void;
  onClearAll?: () => void;
  onInspect: (target: DrawerTarget) => void;
  onAsk: (q: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "done">("all");
  const [customText, setCustomText] = useState("");
  const [copied, setCopied] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const doneCount = useMemo(() => bookmarks.filter((b) => b.done).length, [bookmarks]);
  const pct = bookmarks.length ? Math.round((doneCount / bookmarks.length) * 100) : 0;

  const buildMarkdown = () =>
    [
      "# DocSy Review & Negotiation Checklist",
      `_Exported ${new Date().toISOString().slice(0, 16).replace("T", " ")} · ${doneCount}/${bookmarks.length} checked_`,
      "",
      ...bookmarks.map(
        (b, i) =>
          `## ${b.done ? "[x]" : "[ ]"} ${i + 1}. ${b.isCustom ? b.clause.heading : `[${b.clause.label}] ${b.clause.heading || "Clause"} (${b.filename}, p.${b.clause.page_start})`}\n` +
          `${b.note ? `> **Note:** ${b.note}\n\n` : ""}` +
          `${!b.isCustom ? `${b.clause.text.slice(0, 500)}${b.clause.text.length > 500 ? "…" : ""}\n` : ""}`
      ),
      "_AI-assisted reading notes. Not legal advice._",
    ].join("\n");

  const submitCustom = () => {
    const val = customText.trim();
    if (!val || !onAddCustom) return;
    onAddCustom(val, "Reminder");
    setCustomText("");
  };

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
    return bookmarks
      .filter((b) => {
        if (statusFilter === "done") return Boolean(b.done);
        if (statusFilter === "pending") return !b.done;
        return true;
      })
      .filter(
        (b) =>
          !q ||
          `${b.filename} ${b.clause.label} ${b.clause.heading || ""} ${b.clause.text} ${b.note}`
            .toLowerCase()
            .includes(q)
      );
  }, [bookmarks, query, statusFilter]);

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[var(--text)]">
            Saved lines &amp; checklist
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            Save risky clauses from any tab or add your own reminders before signing.
          </p>
        </div>
        {bookmarks.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={copyChecklist}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--emerald)] cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[var(--emerald)]" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
            <button
              type="button"
              onClick={exportChecklist}
              className="auth-cta-btn inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold cursor-pointer"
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
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition cursor-pointer ${
                  confirmClear
                    ? "border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] text-[var(--risk-high)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-subtle)] hover:border-[var(--risk-high-border)] hover:text-[var(--risk-high)]"
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {confirmClear ? "Confirm?" : "Clear all"}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Add custom reminder input bar */}
      {onAddCustom && (
        <div className="glass-card flex flex-col gap-2 p-2.5 sm:flex-row sm:items-center">
          <input
            type="text"
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submitCustom();
            }}
            placeholder="Add a reminder to check before signing (e.g. Confirm painting deduction)…"
            className="h-9 flex-1 rounded-xl bg-transparent px-3 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none"
          />
          <button
            type="button"
            disabled={!customText.trim()}
            onClick={submitCustom}
            className="auth-cta-btn inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold disabled:opacity-45 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add note
          </button>
        </div>
      )}

      {/* Review progress + filter row */}
      {bookmarks.length > 0 && (
        <div className="glass-card space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[var(--text)]">
              Checklist progress:{" "}
              <span className="font-mono text-[var(--emerald)]">
                {doneCount}/{bookmarks.length}
              </span>{" "}
              checked
            </span>
            <span className="font-mono text-[11px] text-[var(--text-subtle)]">{pct}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-[var(--border)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-400 transition-all duration-500"
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/70 p-0.5 text-xs font-semibold">
              {(
                [
                  { id: "all", label: `All (${bookmarks.length})` },
                  { id: "pending", label: `Pending (${bookmarks.length - doneCount})` },
                  { id: "done", label: `Done (${doneCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-lg px-2.5 py-1 transition cursor-pointer ${
                    statusFilter === tab.id
                      ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-subtle)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter saved items or notes…"
                className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] pl-9 pr-8 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--emerald)] focus:outline-none"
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
          </div>
        </div>
      )}

      {/* Empty state with one-tap practical checklist templates */}
      {bookmarks.length === 0 ? (
        <div className="space-y-4">
          <div className="glass-card p-8 text-center">
            <Bookmark className="mx-auto h-9 w-9 text-[var(--emerald)]" />
            <h3 className="font-display mt-3 text-base font-bold text-[var(--text)]">
              Your signing checklist is empty
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
              Tap the bookmark icon inside <strong>Risks</strong>, <strong>Terms</strong>, or{" "}
              <strong>PDF</strong> — or load a ready-made checklist below to start fast.
            </p>
          </div>

          {onAddCustom && (
            <div className="grid gap-3 md:grid-cols-3">
              {CHECKLIST_TEMPLATES.map((tpl) => (
                <div key={tpl.id} className="bento-tile flex flex-col justify-between gap-3 p-4">
                  <div>
                    <div className="text-xs font-bold text-[var(--text)]">{tpl.title}</div>
                    <ul className="mt-2 space-y-1.5 text-[11px] leading-snug text-[var(--text-muted)]">
                      {tpl.items.map((txt) => (
                        <li key={txt} className="flex items-start gap-1.5">
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--emerald)]" />
                          <span>{txt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      tpl.items.forEach((txt, idx) =>
                        onAddCustom(txt, tpl.title, idx < tpl.items.length - 1)
                      );
                    }}
                    className="inline-flex h-8 items-center justify-center gap-1.5 rounded-xl border border-emerald-500/35 bg-[var(--emerald-soft)] text-[11px] font-semibold text-[var(--emerald)] hover:brightness-110 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Load 3 checks
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card p-8 text-center text-xs text-[var(--text-muted)]">
          No saved items match your current filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => (
            <div
              key={`${b.doc_id}:${b.clause.chunk_id}`}
              className={`glass-card space-y-3 p-5 transition ${b.done ? "opacity-75" : ""}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2.5">
                  {onToggleDone && (
                    <button
                      type="button"
                      onClick={() => onToggleDone(b.doc_id, b.clause.chunk_id)}
                      aria-label={b.done ? "Mark as pending" : "Mark as checked"}
                      className="mt-0.5 shrink-0 text-[var(--emerald)] cursor-pointer"
                    >
                      {b.done ? (
                        <CheckSquare className="h-4 w-4" />
                      ) : (
                        <Square className="h-4 w-4 text-[var(--text-subtle)] hover:text-[var(--text)]" />
                      )}
                    </button>
                  )}
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-[var(--emerald-soft)] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--emerald)]">
                      {b.isCustom ? b.filename : `[${b.clause.label}]`}
                    </span>
                    <h4
                      className={`font-display text-sm font-bold text-[var(--text)] ${
                        b.done ? "line-through opacity-75" : ""
                      }`}
                    >
                      {b.clause.heading || "Untitled clause"}
                    </h4>
                    {!b.isCustom && (
                      <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-subtle)]">
                        {b.filename} · p.{b.clause.page_start}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {!b.isCustom && (
                    <>
                      <button
                        type="button"
                        onClick={() => onInspect({ clause: b.clause, highlightWords: [] })}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--emerald)] cursor-pointer"
                      >
                        <Eye className="h-3 w-3" />
                        Inspect
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onAsk(
                            `Explain clause [${b.clause.label}] in plain language, including exceptions.`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-[var(--emerald)] hover:bg-[var(--emerald-soft)] cursor-pointer"
                      >
                        <MessageSquare className="h-3 w-3" />
                        Ask AI
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemove(b.doc_id, b.clause.chunk_id)}
                    aria-label="Remove item"
                    className="rounded-lg p-1.5 text-[var(--text-subtle)] hover:bg-[var(--risk-high-bg)] hover:text-[var(--risk-high)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {!b.isCustom && (
                <p className="line-clamp-3 text-xs leading-relaxed text-[var(--text-muted)]">
                  {b.clause.text}
                </p>
              )}

              <div>
                <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                  Your note
                </label>
                <textarea
                  rows={1}
                  value={b.note}
                  onChange={(e) => onUpdateNote(b.doc_id, b.clause.chunk_id, e.target.value)}
                  placeholder="e.g. Confirm with agent if this applies to ICU too…"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--emerald)] focus:outline-none"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
