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
import { useEffect, useRef, useState } from "react";
import type { SavedDocRecord, ViewId } from "@/lib/types";

const QUICK_CAPABILITIES: {
  id: ViewId;
  icon: typeof AlertTriangle;
  iconWrap: string;
  hoverBorder: string;
  title: string;
  desc: string;
  delay: string;
}[] = [
  {
    id: "risk",
    icon: AlertTriangle,
    iconWrap: "bg-[var(--risk-high-bg)] text-[var(--risk-high)] border-[var(--risk-high-border)]",
    hoverBorder: "hover:border-rose-400/45",
    title: "Find Risks",
    desc: "Spot extra fees, waiting times & hidden rules before you sign.",
    delay: "0.22s",
  },
  {
    id: "ask",
    icon: MessageSquare,
    iconWrap: "bg-[var(--emerald-soft)] text-[var(--emerald)] border-[var(--risk-low-border)]",
    hoverBorder: "hover:border-emerald-400/45",
    title: "Ask Questions",
    desc: "Ask in English, Hindi, or Hinglish — get simple answers with proof.",
    delay: "0.28s",
  },
  {
    id: "compare",
    icon: GitCompareArrows,
    iconWrap: "bg-sky-500/10 text-sky-500 border-sky-400/25",
    hoverBorder: "hover:border-sky-400/45",
    title: "Compare 2 PDFs",
    desc: "Put two files side-by-side to see what's different or missing.",
    delay: "0.34s",
  },
  {
    id: "clauses",
    icon: FileSearch,
    iconWrap: "bg-[var(--risk-med-bg)] text-[var(--amber)] border-[var(--risk-med-border)]",
    hoverBorder: "hover:border-amber-400/45",
    title: "Important Terms",
    desc: "See all dates, prices, and rules in one clean searchable list.",
    delay: "0.4s",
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
  const [focusClause, setFocusClause] = useState<0 | 1>(0);

  useEffect(() => {
    const id = setInterval(() => {
      setFocusClause((c) => (c === 0 ? 1 : 0));
    }, 3400);
    return () => clearInterval(id);
  }, []);

  const handleGlaze = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--cx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--cy", `${e.clientY - rect.top}px`);
  };

  const handleFiles = (files: FileList | null) => {
    if (!files || !files[0]) return;
    if (!files[0].name.toLowerCase().endsWith(".pdf")) return;
    onUploadFile(files[0]);
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-64px)] max-w-6xl flex-col justify-center gap-4 px-4 py-4 sm:px-6 lg:px-8">
      {/* Focused full-width frosted hero launchpad */}
      <section
        onMouseMove={handleGlaze}
        className="glass-card card-glaze card-sheen-top relative overflow-hidden p-6 sm:p-8 lg:p-10"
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
              className={`group anim-rise-4 mt-5 flex cursor-pointer flex-col items-center justify-between gap-4 rounded-2xl border border-dashed p-4 transition-all duration-200 sm:flex-row sm:px-5 sm:py-4 ${
                dragging
                  ? "border-[var(--emerald)] bg-[var(--emerald-soft)] scale-[1.01]"
                  : "border-[var(--border-strong)] bg-[var(--surface-hover)]/45 hover:border-[var(--text)] hover:bg-[var(--surface-hover)]/75"
              }`}
            >
              <input
                ref={inputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
              <div className="flex items-center gap-3.5 text-center sm:text-left">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text)] shadow-sm transition-transform duration-200 group-hover:-translate-y-0.5">
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Upload className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <div className="text-[14px] font-semibold text-[var(--text)]">
                    {loading
                      ? "Reading PDF & indexing sections…"
                      : "Drop your PDF here, or click to browse"}
                  </div>
                  <div className="text-xs text-[var(--text-subtle)]">
                    Digital PDFs only · Max 25 MB · English, Hindi &amp; Hinglish
                  </div>
                </div>
              </div>
              <span className="auth-cta-btn inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-5 text-[13px] font-semibold">
                Choose PDF
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </div>

            {sampleAvailable && (
              <div className="anim-rise-4 mt-3.5 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={onLoadSample}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/90 px-4 text-[13px] font-semibold text-[var(--text)] transition hover:border-[var(--emerald)] hover:bg-[var(--emerald-soft)] disabled:opacity-60 cursor-pointer"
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
              <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/88 p-5 shadow-xl transition-transform duration-300 hover:-translate-y-0.5">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                  <span className="rounded-md bg-[var(--cta-bg)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--cta-fg)]">
                    § 9.A.2
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-subtle)]">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--emerald)]" />
                    Page 5 · Sample Policy
                  </span>
                </div>
                <div className="mt-3.5 space-y-2.5">
                  <div className="h-2 w-4/5 rounded-full bg-[var(--border-strong)]" />
                  <div className="h-2 w-3/5 rounded-full bg-[var(--border)]" />
                  <div
                    className={`flex items-center justify-between gap-2 rounded-xl border border-[var(--risk-med-border)] border-l-[3px] border-l-[var(--amber)] bg-[var(--risk-med-bg)] px-3.5 py-2.5 transition-all duration-500 ${
                      focusClause === 0 ? "preview-row-active-med scale-[1.01]" : "opacity-80"
                    }`}
                  >
                    <span className="text-[12px] font-semibold text-[var(--risk-med)]">
                      Joint replacement — 24-month wait
                    </span>
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--amber)] transition-opacity ${
                        focusClause === 0 ? "animate-pulse opacity-100" : "opacity-35"
                      }`}
                    />
                  </div>
                  <div
                    className={`flex items-center justify-between gap-2 rounded-xl border border-[var(--risk-high-border)] border-l-[3px] border-l-[var(--risk-high)] bg-[var(--risk-high-bg)] px-3.5 py-2.5 transition-all duration-500 ${
                      focusClause === 1 ? "preview-row-active-high scale-[1.01]" : "opacity-80"
                    }`}
                  >
                    <span className="text-[12px] font-semibold text-[var(--risk-high)]">
                      Room rent capped at 1% sum insured
                    </span>
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--risk-high)] transition-opacity ${
                        focusClause === 1 ? "animate-pulse opacity-100" : "opacity-35"
                      }`}
                    />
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

      {/* Clickable 4-card feature launcher with subtle tinted icons & stagger entrance */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {QUICK_CAPABILITIES.map((cap) => {
          const Icon = cap.icon;
          return (
            <button
              key={cap.id}
              type="button"
              onMouseMove={handleGlaze}
              onClick={() => onSelectTab?.(cap.id)}
              style={{ animation: `riseIn 0.48s cubic-bezier(0.22, 1, 0.36, 1) ${cap.delay} both` }}
              className={`group glass-card glass-card-hover card-glaze flex flex-col gap-2 p-5 text-left cursor-pointer ${cap.hoverBorder}`}
            >
              <div className="relative z-10 flex items-center justify-between">
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-transform duration-200 group-hover:scale-105 ${cap.iconWrap}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-[var(--text-subtle)] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--text)]" />
              </div>
              <div className="relative z-10 mt-1 text-[13.5px] font-bold text-[var(--text)]">
                {cap.title}
              </div>
              <p className="relative z-10 text-[12px] leading-snug text-[var(--text-muted)]">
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
