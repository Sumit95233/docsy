"use client";

import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  FileText,
  Flag,
  GitCompareArrows,
  History,
  Loader2,
  MessageSquare,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { useRef, useState } from "react";
import type { SavedDocRecord, ViewId } from "@/lib/types";

interface StarterSpec {
  badge: string;
  title: string;
  subtitle: string;
  sampleCta: string;
  dropHint: string;
}

const STARTER_META: Record<Exclude<ViewId, "saved">, StarterSpec> = {
  risk: {
    badge: "Instant Safety Check",
    title: "Spot hidden traps before you sign",
    subtitle: "Upload any policy, lease, loan, or offer letter to uncover extra charges, caps, waiting times, and risky rules.",
    sampleCta: "Scan sample health policy",
    dropHint: "Drop a PDF to scan for hidden risks",
  },
  ask: {
    badge: "Plain-Language Q&A",
    title: "Ask anything in English, Hindi, or Hinglish",
    subtitle: "Every answer points straight to the exact PDF page — no guessing, no confusing legal words.",
    sampleCta: "Try on sample health policy",
    dropHint: "Drop a PDF to start asking questions",
  },
  compare: {
    badge: "Side-by-Side Diff",
    title: "Compare two PDFs in seconds",
    subtitle: "Put an old vs new policy, lease draft, or bank offer side-by-side to catch what changed or went missing.",
    sampleCta: "Load sample as PDF A",
    dropHint: "Drop your first PDF (PDF A) to begin",
  },
  clauses: {
    badge: "Organized Clause Explorer",
    title: "Browse & search every single term",
    subtitle: "Read cleanly grouped sections, check key numbers, and run instant keyword + meaning search — zero AI wait.",
    sampleCta: "Explore sample terms",
    dropHint: "Drop a PDF to organize all its terms",
  },
  pdf: {
    badge: "Proof-First Viewer",
    title: "See highlights right on the PDF page",
    subtitle: "Flip through crisp rendered pages with risky lines, deadlines, and search words highlighted in place.",
    sampleCta: "Open sample PDF pages",
    dropHint: "Drop a PDF to inspect highlighted pages",
  },
};

const ASK_QUICK_STARTERS = [
  "Kya dental cover hai?",
  "Room rent limit kya hai?",
  "Waiting period kitna hai?",
  "Is knee replacement covered?",
];

export function TabEmptyStarter({
  tab,
  sampleAvailable,
  loading,
  error,
  savedDocs = [],
  onUploadFile,
  onLoadSample,
  onLoadSampleB,
  onCompareSamples,
  onLoadSampleAndAsk,
  onOpenSaved,
  onDeleteSaved,
}: {
  tab: Exclude<ViewId, "saved">;
  sampleAvailable: boolean;
  loading: boolean;
  error: string | null;
  savedDocs?: SavedDocRecord[];
  onUploadFile: (file: File) => void;
  onLoadSample: () => void;
  onLoadSampleB?: () => void;
  onCompareSamples?: () => void;
  onLoadSampleAndAsk: (q: string) => void;
  onOpenSaved: (record: SavedDocRecord) => void;
  onDeleteSaved: (docId: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const meta = STARTER_META[tab];

  const handleFiles = (files: FileList | null) => {
    if (!files || !files[0]) return;
    if (!files[0].name.toLowerCase().endsWith(".pdf")) return;
    onUploadFile(files[0]);
  };

  const Icon =
    tab === "risk"
      ? Flag
      : tab === "ask"
        ? MessageSquare
        : tab === "compare"
          ? GitCompareArrows
          : tab === "clauses"
            ? FileText
            : BookOpen;

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-110px)] max-w-5xl flex-col justify-center gap-6 px-4 py-8 sm:px-6 animate-fade-up">
      {/* Top centered intro */}
      <div className="mx-auto max-w-2xl text-center">
        <div className="hero-pill-gleam inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)]/75 px-3.5 py-1 text-[11px] font-semibold text-[var(--text-muted)] backdrop-blur-md">
          <Icon className="h-3.5 w-3.5 text-[var(--emerald)]" />
          {meta.badge}
        </div>
        <h1 className="font-display mt-4 text-3xl font-extrabold tracking-[-0.035em] text-[var(--text)] sm:text-4xl">
          {meta.title}
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-muted)] sm:text-[15px]">
          {meta.subtitle}
        </p>
      </div>

      {/* Comet-beam dropbar right inside the tab */}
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
        className={`group command-dropbar mx-auto flex w-full max-w-2xl cursor-pointer flex-col items-center justify-between gap-3.5 rounded-2xl p-2.5 pl-4 sm:flex-row ${
          dragging ? "scale-[1.02] ring-4 ring-emerald-500/25" : ""
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <div className="flex min-w-0 items-center gap-3.5 text-left">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-sky-500/10 text-[var(--emerald)] ring-1 ring-emerald-500/30">
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-[var(--text)]">
              {loading ? "Reading your PDF…" : dragging ? "Release to open right here" : meta.dropHint}
            </div>
            <div className="text-[11.5px] text-[var(--text-subtle)]">
              Public digital PDFs · Max 25 MB
            </div>
          </div>
        </div>
        <span className="auth-cta-btn inline-flex h-10 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl px-5 text-xs font-semibold sm:w-auto">
          Upload PDF
          <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </div>

      {/* Tab-specific interactive preview panel */}
      <div className="mx-auto w-full max-w-3xl">
        {tab === "risk" && (
          <div className="bento-tile grid gap-3 p-5 sm:grid-cols-2">
            {[
              { title: "Room rent & sub-limits", tag: "High", desc: "Catches 1% caps & hidden proportionate cuts.", tone: "high" },
              { title: "Waiting periods", tag: "Medium", desc: "Spots 24–48 month delays before claims work.", tone: "med" },
              { title: "Exit & late penalties", tag: "High", desc: "Flags foreclosure fees, lock-ins & fines.", tone: "high" },
              { title: "Auto-extracted numbers", tag: "Instant", desc: "Pulls every date, %, and amount with page links.", tone: "low" },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/65 p-3.5"
              >
                <AlertTriangle
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    item.tone === "high"
                      ? "text-[var(--risk-high)]"
                      : item.tone === "med"
                        ? "text-[var(--risk-med)]"
                        : "text-[var(--emerald)]"
                  }`}
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[var(--text)]">{item.title}</span>
                    <span className="rounded-full bg-[var(--surface-hover)] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[var(--text-muted)]">
                      {item.tag}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "ask" && (
          <div className="bento-tile space-y-3 p-5 text-center">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
              Tap a starter question to test on the sample policy
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {ASK_QUICK_STARTERS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={loading || !sampleAvailable}
                  onClick={() => onLoadSampleAndAsk(q)}
                  className="group flex items-center justify-between gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/75 px-3.5 py-2.5 text-left text-xs font-semibold text-[var(--text)] transition hover:border-emerald-500/50 hover:bg-[var(--emerald-soft)] cursor-pointer disabled:opacity-50"
                >
                  <span className="truncate">&ldquo;{q}&rdquo;</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-subtle)] transition group-hover:translate-x-0.5 group-hover:text-[var(--emerald)]" />
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === "compare" && (
          <div className="bento-tile flex flex-col items-center justify-center gap-4 p-6 sm:flex-row sm:gap-8">
            <div className="flex h-28 w-36 flex-col justify-between rounded-xl border border-[var(--border-strong)] bg-[var(--surface-solid)] p-3 shadow-lg">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">PDF A · Base</span>
              <div className="space-y-1.5">
                <div className="h-1.5 w-full rounded-full bg-[var(--border-strong)]" />
                <div className="h-1.5 w-3/4 rounded-full bg-[var(--border)]" />
              </div>
              <span className="rounded bg-[var(--risk-high-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--risk-high)]">− 1% room cap</span>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-emerald-500/35 bg-[var(--emerald-soft)] font-mono text-xs font-extrabold text-[var(--emerald)] shadow-[0_0_24px_rgba(16,185,129,0.28)]">
              VS
            </div>
            <div className="flex h-28 w-36 flex-col justify-between rounded-xl border border-emerald-500/35 bg-[var(--surface-solid)] p-3 shadow-lg">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--emerald)]">PDF B · Compare</span>
              <div className="space-y-1.5">
                <div className="h-1.5 w-full rounded-full bg-[var(--border-strong)]" />
                <div className="h-1.5 w-4/5 rounded-full bg-[var(--border)]" />
              </div>
              <span className="rounded bg-[var(--emerald-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--emerald)]">+ No room cap</span>
            </div>
          </div>
        )}

        {tab === "clauses" && (
          <div className="bento-tile space-y-2.5 p-5">
            <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/80 px-3 py-2 text-xs text-[var(--text-subtle)]">
              <Search className="h-3.5 w-3.5 text-[var(--emerald)]" />
              <span>Instant search across every section, date, limit, and rule…</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                { ref: "§ 2.1", title: "Room Rent Limit", pg: "p.5" },
                { ref: "§ 4.3", title: "Key Exclusions", pg: "p.8" },
                { ref: "§ 9.A.2", title: "Waiting Period", pg: "p.11" },
              ].map((c) => (
                <div
                  key={c.ref}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/65 p-3"
                >
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="font-bold text-[var(--emerald)]">{c.ref}</span>
                    <span className="text-[var(--text-subtle)]">{c.pg}</span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[var(--text)]">{c.title}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "pdf" && (
          <div className="bento-tile mx-auto max-w-md space-y-2.5 rounded-2xl p-5">
            <div className="flex items-center justify-between text-[11px] text-[var(--text-subtle)]">
              <span className="font-mono font-semibold text-[var(--text)]">Page 5 · Preview</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--emerald-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--emerald)]">
                <CheckCircle2 className="h-3 w-3" /> Highlighted proof
              </span>
            </div>
            <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/90 p-3.5">
              <div className="h-2 w-4/5 rounded-full bg-[var(--border-strong)]" />
              <div className="rounded-md bg-amber-400/25 px-2 py-1 text-[11px] font-semibold text-[var(--text)] ring-1 ring-amber-400/40">
                Room rent shall not exceed 1% of Sum Insured per day…
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--border)]" />
              <div className="rounded-md bg-emerald-500/20 px-2 py-1 text-[11px] font-semibold text-[var(--text)] ring-1 ring-emerald-500/35">
                Emergency ambulance covered up to ₹2,000 per claim…
              </div>
              <div className="h-2 w-2/3 rounded-full bg-[var(--border)]" />
            </div>
          </div>
        )}
      </div>

      {/* Action row + recent saved PDFs */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {sampleAvailable && (
          <>
            <button
              type="button"
              disabled={loading}
              onClick={onLoadSample}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)]/80 px-4 text-xs font-semibold text-[var(--text)] backdrop-blur-md transition hover:border-emerald-500/55 hover:bg-[var(--emerald-soft)] cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-[var(--emerald)]" />
              )}
              {meta.sampleCta}
            </button>

            {tab === "compare" && onLoadSampleB && (
              <button
                type="button"
                disabled={loading}
                onClick={onLoadSampleB}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)]/80 px-4 text-xs font-semibold text-[var(--text)] backdrop-blur-md transition hover:border-sky-500/55 hover:bg-sky-500/10 cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                )}
                Load sample as PDF B
              </button>
            )}

            {tab === "compare" && onCompareSamples && (
              <button
                type="button"
                disabled={loading}
                onClick={onCompareSamples}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-emerald-500/45 bg-[var(--emerald-soft)] px-4 text-xs font-semibold text-[var(--emerald)] backdrop-blur-md transition hover:brightness-110 cursor-pointer disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <GitCompareArrows className="h-3.5 w-3.5" />
                )}
                Compare Sample A vs B
              </button>
            )}
          </>
        )}

        {savedDocs.slice(0, 3).map((sd) => (
          <div
            key={sd.doc_id}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)]/70 py-1 pl-3 pr-1.5 text-[11.5px] text-[var(--text-muted)] backdrop-blur-md"
          >
            <History className="h-3 w-3 shrink-0 text-[var(--text-subtle)]" />
            <button
              type="button"
              onClick={() => onOpenSaved(sd)}
              className="max-w-[160px] truncate font-medium hover:text-[var(--text)] cursor-pointer"
            >
              {sd.filename}
            </button>
            <button
              type="button"
              onClick={() => onDeleteSaved(sd.doc_id)}
              aria-label={`Remove ${sd.filename}`}
              className="rounded-full p-0.5 text-[var(--text-subtle)] hover:bg-[var(--risk-high-bg)] hover:text-[var(--risk-high)] cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        ))}
      </div>

      {error && (
        <p className="text-center text-xs font-medium text-[var(--risk-high)]">{error}</p>
      )}
    </div>
  );
}
