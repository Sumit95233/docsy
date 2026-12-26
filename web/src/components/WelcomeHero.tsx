"use client";

import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  FileSearch,
  FileText,
  GitCompareArrows,
  HelpCircle,
  History,
  Loader2,
  MessageSquare,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { useRef, useState } from "react";
import type { SavedDocRecord, ViewId } from "@/lib/types";

const QUICK_CAPABILITIES: {
  id: ViewId;
  icon: typeof AlertTriangle;
  title: string;
  desc: string;
}[] = [
  {
    id: "risk",
    icon: AlertTriangle,
    title: "Find Risks",
    desc: "Spot extra fees, waiting times & hidden rules before you sign.",
  },
  {
    id: "ask",
    icon: MessageSquare,
    title: "Ask Questions",
    desc: "Ask in English, Hindi, or Hinglish — get simple answers with proof.",
  },
  {
    id: "compare",
    icon: GitCompareArrows,
    title: "Compare 2 PDFs",
    desc: "Put two files side-by-side to see what's different or missing.",
  },
  {
    id: "clauses",
    icon: FileSearch,
    title: "Important Terms",
    desc: "See all dates, prices, and rules in one clean searchable list.",
  },
];

export function WelcomeHero({
  sampleAvailable,
  loading,
  error,
  savedDocs = [],
  activeDocId = null,
  onUploadFile,
  onLoadSample,
  onSelectTab,
  onOpenSaved,
  onDeleteSaved,
}: {
  sampleAvailable: boolean;
  loading: boolean;
  error: string | null;
  savedDocs?: SavedDocRecord[];
  activeDocId?: string | null;
  onUploadFile: (file: File) => void;
  onLoadSample: () => void;
  onSelectTab?: (tab: ViewId) => void;
  onOpenSaved?: (record: SavedDocRecord) => void;
  onDeleteSaved?: (docId: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || !files[0]) return;
    if (!files[0].name.toLowerCase().endsWith(".pdf")) return;
    onUploadFile(files[0]);
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-60px)] max-w-6xl flex-col justify-center gap-4 px-4 py-4 sm:px-6 lg:px-8 animate-fade-up">
      {/* Focused full-width hero launchpad — zero sidebar, fits cleanly above fold */}
      <section
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--cx", `${e.clientX - rect.left}px`);
          e.currentTarget.style.setProperty("--cy", `${e.clientY - rect.top}px`);
        }}
        className="glass-card card-glaze relative overflow-hidden p-6 sm:p-8 lg:p-9"
      >
        <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[1.2fr_0.88fr]">
          <div>
            <div className="anim-rise-1 inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-hover)] px-3 py-1 text-[11px] font-semibold text-[var(--text-muted)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--emerald)]" />
              Verified Document AI
            </div>

            <h1 className="anim-rise-2 font-display mt-3.5 text-4xl font-extrabold leading-[1.03] tracking-[-0.036em] text-[var(--text)] sm:text-[50px]">
              Know before{" "}
              <span className="text-[var(--text-muted)]">you sign.</span>
            </h1>

            <p className="anim-rise-3 mt-3 max-w-xl text-[14.5px] leading-relaxed text-[var(--text-muted)]">
              Upload any insurance policy, rental lease, or loan PDF.{" "}
              <strong className="font-semibold text-[var(--text)]">DocSy</strong>{" "}
              flags risky fine print, answers in plain language, and links every claim straight to its{" "}
              <span className="font-medium text-[var(--text)]">exact PDF page</span>.
            </p>

            {/* Dropzone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                handleFiles(e.dataTransfer.files);
              }}
              onClick={() => !loading && inputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") inputRef.current?.click();
              }}
              className={`anim-rise-4 mt-5 flex cursor-pointer flex-col items-center justify-between gap-4 rounded-2xl border border-dashed p-4 transition sm:flex-row ${
                dragging
                  ? "border-[var(--emerald)] bg-[var(--emerald-soft)] scale-[1.01]"
                  : "border-[var(--border-strong)] bg-[var(--surface-hover)]/50 hover:border-[var(--text)]"
              }`}
            >
              <input
                ref={inputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
              <div className="flex items-center gap-3 text-center sm:text-left">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text)]">
                  {loading ? (
                    <Loader2 className="h-4.5 w-4.5 animate-spin" />
                  ) : (
                    <Upload className="h-4.5 w-4.5" />
                  )}
                </div>
                <div>
                  <div className="text-sm font-semibold text-[var(--text)]">
                    {loading
                      ? "Reading PDF & indexing clauses…"
                      : "Drop your PDF here, or click to browse"}
                  </div>
                  <div className="text-xs text-[var(--text-subtle)]">
                    Digital PDFs only · Max 25 MB · English, Hindi &amp; Hinglish
                  </div>
                </div>
              </div>
              <span className="auth-cta-btn inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold">
                Choose PDF
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>

            {sampleAvailable && (
              <div className="anim-rise-4 mt-3 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={onLoadSample}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--emerald)] hover:bg-[var(--emerald-soft)] disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-[var(--emerald)]" />
                  )}
                  Try sample health policy
                </button>
                <span className="text-[11px] text-[var(--text-subtle)]">
                  1. Pick PDF &nbsp;→&nbsp; 2. Check risks &nbsp;→&nbsp; 3. Ask in plain words
                </span>
              </div>
            )}

            {error && (
              <div className="mt-3 flex items-center gap-2 rounded-xl border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] px-4 py-2 text-xs text-[var(--risk-high)]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Clean preview card — zero overlap, zero truncation */}
          <div className="anim-card-in hidden lg:block" aria-hidden="true">
            <div className="space-y-2.5">
              <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/90 p-4 shadow-lg">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                  <span className="rounded-md bg-[var(--cta-bg)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--cta-fg)]">
                    § 9.A.2
                  </span>
                  <span className="text-[11px] font-medium text-[var(--text-subtle)]">
                    Page 5 · Sample Policy
                  </span>
                </div>
                <div className="mt-3.5 space-y-2">
                  <div className="h-2 w-4/5 rounded-full bg-[var(--border-strong)]" />
                  <div className="h-2 w-3/5 rounded-full bg-[var(--border)]" />
                  <div className="rounded-xl border border-[var(--risk-med-border)] border-l-[3px] border-l-[var(--amber)] bg-[var(--risk-med-bg)] px-3 py-2">
                    <div className="text-[11.5px] font-semibold text-[var(--risk-med)]">
                      Joint replacement — 24-month wait
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--risk-high-border)] border-l-[3px] border-l-[var(--risk-high)] bg-[var(--risk-high-bg)] px-3 py-2">
                    <span className="text-[11.5px] font-semibold text-[var(--risk-high)]">
                      Room rent capped at 1% sum insured
                    </span>
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--risk-high)]" />
                  </div>
                  <div className="h-2 w-11/12 rounded-full bg-[var(--border)]" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/80 px-2.5 py-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--emerald)]" />
                  <div className="min-w-0 leading-tight">
                    <div className="whitespace-nowrap text-[10.5px] font-semibold text-[var(--text)]">Page Proof</div>
                    <div className="whitespace-nowrap text-[9.5px] text-[var(--text-subtle)]">Exact line</div>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/80 px-2.5 py-2">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[var(--risk-high)]" />
                  <div className="min-w-0 leading-tight">
                    <div className="whitespace-nowrap text-[10.5px] font-semibold text-[var(--text)]">Red Flags</div>
                    <div className="whitespace-nowrap text-[9.5px] text-[var(--text-subtle)]">Auto-found</div>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/80 px-2.5 py-2">
                  <HelpCircle className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                  <div className="min-w-0 leading-tight">
                    <div className="whitespace-nowrap text-[10.5px] font-semibold text-[var(--text)]">Honest AI</div>
                    <div className="whitespace-nowrap text-[9.5px] text-[var(--text-subtle)]">No guessing</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Clickable 4-card feature launcher */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {QUICK_CAPABILITIES.map((cap) => {
          const Icon = cap.icon;
          return (
            <button
              key={cap.id}
              type="button"
              onClick={() => onSelectTab?.(cap.id)}
              className="group glass-card glass-card-hover flex flex-col gap-1.5 p-4 text-left cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-hover)] text-[var(--text)]">
                  <Icon className="h-4 w-4" />
                </div>
                <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-subtle)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--text)]" />
              </div>
              <div className="mt-1 text-[13px] font-semibold text-[var(--text)]">
                {cap.title}
              </div>
              <p className="text-[11.5px] leading-snug text-[var(--text-muted)]">
                {cap.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Compact recent documents strip (only appears once user has history) */}
      {savedDocs.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 px-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
            <History className="h-3.5 w-3.5" />
            Recent
          </span>
          {savedDocs.slice(0, 5).map((sd) => (
            <div
              key={sd.doc_id}
              className={`inline-flex items-center gap-1.5 rounded-full border py-1 pl-3 pr-1.5 text-[11.5px] transition ${
                activeDocId === sd.doc_id
                  ? "border-[var(--emerald)] bg-[var(--emerald-soft)] text-[var(--text)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
              }`}
            >
              <button
                type="button"
                onClick={() => onOpenSaved?.(sd)}
                className="inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="h-3 w-3 shrink-0" />
                <span className="max-w-[180px] truncate font-medium">{sd.filename}</span>
                <span className="font-mono text-[10px] text-[var(--text-subtle)]">
                  {sd.clause_count}
                </span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteSaved?.(sd.doc_id)}
                aria-label={`Remove ${sd.filename}`}
                className="rounded-full p-1 text-[var(--text-subtle)] hover:bg-[var(--risk-high-bg)] hover:text-[var(--risk-high)] cursor-pointer"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
