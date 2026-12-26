"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileSearch,
  GitCompareArrows,
  HelpCircle,
  Loader2,
  MessageSquare,
  Sparkles,
  Upload,
} from "lucide-react";
import { useRef, useState } from "react";

const QUICK_CAPABILITIES = [
  {
    icon: AlertTriangle,
    title: "Risk Scan",
    desc: "Spots caps, waiting periods, penalties, and hidden traps automatically.",
  },
  {
    icon: MessageSquare,
    title: "Ask & Verify",
    desc: "Ask in English, Hindi, or Hinglish — every answer links to its PDF page.",
  },
  {
    icon: GitCompareArrows,
    title: "Compare PDFs",
    desc: "Check two contracts side-by-side to catch missing or stricter clauses.",
  },
  {
    icon: FileSearch,
    title: "Key Facts",
    desc: "Extracts dates, percentages, limits, and fees into a clean summary.",
  },
];

export function WelcomeHero({
  sampleAvailable,
  loading,
  error,
  onUploadFile,
  onLoadSample,
}: {
  sampleAvailable: boolean;
  loading: boolean;
  error: string | null;
  isSignedIn?: boolean;
  onUploadFile: (file: File) => void;
  onLoadSample: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (files: FileList | null) => {
    if (!files || !files[0]) return;
    if (!files[0].name.toLowerCase().endsWith(".pdf")) return;
    onUploadFile(files[0]);
  };

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-61px)] max-w-6xl flex-col justify-center gap-6 px-4 py-6 sm:px-6 lg:px-8 animate-fade-up">
      {/* Focused workspace launchpad — zero marketing bloat */}
      <section
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--cx", `${e.clientX - rect.left}px`);
          e.currentTarget.style.setProperty("--cy", `${e.clientY - rect.top}px`);
        }}
        className="glass-card card-glaze relative overflow-hidden p-6 sm:p-9 lg:p-10"
      >
        <div className="relative z-10 grid items-center gap-10 lg:grid-cols-[1.18fr_0.92fr]">
          <div>
            <div className="anim-rise-1 inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-hover)] px-3 py-1 text-[11px] font-semibold text-[var(--text-muted)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--emerald)]" />
              Verified Document AI
            </div>

            <h1 className="anim-rise-2 font-display mt-4 text-4xl font-extrabold leading-[1.04] tracking-[-0.036em] text-[var(--text)] sm:text-5xl">
              Know before
              <br />
              <span className="text-[var(--text-muted)]">you sign.</span>
            </h1>

            <p className="anim-rise-3 mt-3.5 max-w-lg text-[14.5px] leading-relaxed text-[var(--text-muted)]">
              Upload any insurance policy, rental lease, or loan PDF.{" "}
              <strong className="font-semibold text-[var(--text)]">DocSy</strong>{" "}
              flags risky fine print, answers in plain language, and links every claim straight to its{" "}
              <span className="font-medium text-[var(--text)]">exact PDF page</span>.
            </p>

            {/* Primary dropzone */}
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
              className={`anim-rise-4 mt-6 flex cursor-pointer flex-col items-center justify-between gap-4 rounded-2xl border border-dashed p-4 transition sm:flex-row sm:p-5 ${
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
              <div className="flex items-center gap-3.5 text-center sm:text-left">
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
              <div className="anim-rise-4 mt-3.5">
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
              </div>
            )}

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] px-4 py-2.5 text-sm text-[var(--risk-high)]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Clean preview card — zero overlap, zero truncation */}
          <div className="anim-card-in hidden lg:block" aria-hidden="true">
            <div className="space-y-3">
              <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/90 p-5 shadow-lg">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                  <span className="rounded-md bg-[var(--cta-bg)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--cta-fg)]">
                    § 9.A.2
                  </span>
                  <span className="text-[11px] font-medium text-[var(--text-subtle)]">
                    Page 5 · Sample Policy
                  </span>
                </div>
                <div className="mt-4 space-y-2.5">
                  <div className="h-2 w-4/5 rounded-full bg-[var(--border-strong)]" />
                  <div className="h-2 w-3/5 rounded-full bg-[var(--border)]" />
                  <div className="rounded-xl border border-[var(--risk-med-border)] border-l-[3px] border-l-[var(--amber)] bg-[var(--risk-med-bg)] px-3.5 py-2.5">
                    <div className="text-[12px] font-semibold text-[var(--risk-med)]">
                      Joint replacement — 24-month wait
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--risk-high-border)] border-l-[3px] border-l-[var(--risk-high)] bg-[var(--risk-high-bg)] px-3.5 py-2.5">
                    <span className="text-[12px] font-semibold text-[var(--risk-high)]">
                      Room rent capped at 1% sum insured
                    </span>
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--risk-high)]" />
                  </div>
                  <div className="h-2 w-11/12 rounded-full bg-[var(--border)]" />
                  <div className="h-2 w-2/3 rounded-full bg-[var(--border)]" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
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

      {/* Compact 4-card workspace capability strip */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {QUICK_CAPABILITIES.map((cap) => {
          const Icon = cap.icon;
          return (
            <div
              key={cap.title}
              className="glass-card glass-card-hover flex flex-col gap-2 p-4"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-hover)] text-[var(--text)]">
                <Icon className="h-4 w-4" />
              </div>
              <div className="text-[13px] font-semibold text-[var(--text)]">
                {cap.title}
              </div>
              <p className="text-[12px] leading-relaxed text-[var(--text-muted)]">
                {cap.desc}
              </p>
            </div>
          );
        })}
      </div>

      {/* Minimal supported document hint */}
      <p className="text-center text-[11.5px] text-[var(--text-subtle)]">
        Works best with digital PDFs · Insurance · Rental Leases · Loan Agreements · Offer Letters · NDAs
      </p>
    </div>
  );
}
