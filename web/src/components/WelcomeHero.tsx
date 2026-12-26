"use client";

import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  History,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { useRef, useState } from "react";
import type { SavedDocRecord, ViewId } from "@/lib/types";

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

  // SVG Risk Gauge ring geometry (r = 30 -> circumference = 188.5, 62% filled)
  const r = 30;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - 0.62);

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-64px)] max-w-6xl flex-col justify-center gap-7 px-4 py-6 sm:px-6 lg:px-8">
      {/* === Open, borderless centered editorial hero floating directly over the silk canvas === */}
      <section className="mx-auto flex w-full max-w-3xl flex-col items-center text-center">
        <div className="anim-rise-1 inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)]/70 px-3.5 py-1 text-[11.5px] font-medium text-[var(--text-muted)] backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--emerald)] shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
          Simple AI PDF Reader · English, Hindi &amp; Hinglish
        </div>

        <h1 className="anim-rise-2 font-display mt-5 text-[42px] font-extrabold leading-[1.03] tracking-[-0.04em] text-[var(--text)] sm:text-[58px]">
          Understand any PDF
          <br />
          <span className="hero-accent-text">before you sign.</span>
        </h1>

        <p className="anim-rise-3 mt-3.5 max-w-xl text-[15px] leading-relaxed text-[var(--text-muted)] sm:text-[16px]">
          Drop a policy, lease, or loan. Get hidden risks, plain answers, and exact page proof — in seconds.
        </p>

        {/* Single sculpted floating Command Dropzone Bar */}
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
          className={`group anim-rise-4 command-dropbar mt-7 flex w-full max-w-2xl cursor-pointer flex-col items-center justify-between gap-4 rounded-2xl p-2.5 pl-4 transition-all duration-200 sm:flex-row ${
            dragging ? "scale-[1.015] border-[var(--emerald)] ring-4 ring-[var(--emerald)]/15" : ""
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
          <div className="flex min-w-0 items-center gap-3 text-left">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--emerald-soft)] text-[var(--emerald)] ring-1 ring-emerald-500/20 transition-transform duration-200 group-hover:scale-105">
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Upload className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <div className="truncate text-[14px] font-semibold text-[var(--text)]">
                {loading ? "Reading your PDF…" : "Drop your PDF here, or click to choose"}
              </div>
              <div className="text-[11.5px] text-[var(--text-subtle)]">
                Public digital PDFs · Max 25 MB
              </div>
            </div>
          </div>

          <span className="auth-cta-btn inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl px-6 text-[13.5px] font-semibold sm:w-auto">
            Upload PDF
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </span>
        </div>

        {/* Calm secondary quick-action row */}
        <div className="anim-rise-4 mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[12px]">
          {sampleAvailable && (
            <button
              type="button"
              disabled={loading}
              onClick={onLoadSample}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)]/75 px-3.5 py-1.5 font-semibold text-[var(--text)] backdrop-blur-md transition hover:border-[var(--emerald)] hover:bg-[var(--emerald-soft)] cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-[var(--emerald)]" />
              )}
              Try sample health policy
            </button>
          )}
          <span className="hidden text-[var(--text-subtle)] sm:inline">
            Works for insurance · leases · loans · offer letters
          </span>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] px-4 py-2 text-xs font-medium text-[var(--risk-high)]">
            {error}
          </div>
        )}
      </section>

      {/* === Asymmetric 3-Tile Interactive Visual Bento (real mini UI previews, zero box-soup!) === */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Tile 1: Live Animated Risk Gauge (5 cols) */}
        <button
          type="button"
          onMouseMove={handleGlaze}
          onClick={() => onSelectTab?.("risk")}
          style={{ animation: "riseIn 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.24s both" }}
          className="group bento-tile card-glaze flex flex-col justify-between gap-4 p-5 text-left lg:col-span-5 cursor-pointer"
        >
          <div className="relative z-10 flex items-center justify-between">
            <div>
              <div className="text-[13.5px] font-bold text-[var(--text)]">Spot Hidden Risks</div>
              <div className="text-[11.5px] text-[var(--text-muted)]">Instant 0–100 safety score</div>
            </div>
            <ArrowUpRight className="h-4 w-4 text-[var(--text-subtle)] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--text)]" />
          </div>

          <div className="relative z-10 flex items-center gap-4">
            {/* Animated circular SVG gauge */}
            <div className="relative flex h-[76px] w-[76px] shrink-0 items-center justify-center">
              <svg width="76" height="76" viewBox="0 0 76 76" className="-rotate-90">
                <circle
                  cx="38"
                  cy="38"
                  r={r}
                  fill="none"
                  stroke="var(--border-strong)"
                  strokeWidth="6"
                />
                <circle
                  cx="38"
                  cy="38"
                  r={r}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={offset}
                  className="gauge-arc"
                  style={
                    {
                      "--gauge-circ": `${circ}`,
                      "--gauge-offset": `${offset}`,
                    } as React.CSSProperties
                  }
                />
              </svg>
              <div className="absolute text-center leading-none">
                <div className="font-display text-[17px] font-extrabold text-[var(--text)]">62</div>
                <div className="mt-0.5 text-[9px] font-semibold uppercase tracking-wider text-[var(--risk-med)]">
                  Caution
                </div>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="truncate font-medium text-[var(--text)]">Room rent cap</span>
                  <span className="font-mono font-semibold text-[var(--risk-high)]">1%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
                  <div className="h-full w-[82%] rounded-full bg-[var(--risk-high)] transition-all duration-500 group-hover:w-[90%]" />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="truncate font-medium text-[var(--text)]">Waiting period</span>
                  <span className="font-mono font-semibold text-[var(--risk-med)]">24 mo</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
                  <div className="h-full w-[64%] rounded-full bg-[var(--amber)] transition-all duration-500 group-hover:w-[72%]" />
                </div>
              </div>
            </div>
          </div>
        </button>

        {/* Tile 2: Miniature Live Q&A Chat Preview (4 cols) */}
        <button
          type="button"
          onMouseMove={handleGlaze}
          onClick={() => onSelectTab?.("ask")}
          style={{ animation: "riseIn 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.32s both" }}
          className="group bento-tile card-glaze flex flex-col justify-between gap-3.5 p-5 text-left lg:col-span-4 cursor-pointer"
        >
          <div className="relative z-10 flex items-center justify-between">
            <div>
              <div className="text-[13.5px] font-bold text-[var(--text)]">Ask in Any Language</div>
              <div className="text-[11.5px] text-[var(--text-muted)]">Every answer shows proof</div>
            </div>
            <ArrowUpRight className="h-4 w-4 text-[var(--text-subtle)] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--text)]" />
          </div>

          <div className="relative z-10 space-y-2">
            <div className="ml-auto max-w-[88%] rounded-xl rounded-tr-sm bg-[var(--cta-bg)] px-3 py-1.5 text-[11.5px] font-medium text-[var(--cta-fg)] shadow-sm">
              Kya dental cover hai?
            </div>
            <div className="flex max-w-[96%] items-start gap-2 rounded-xl rounded-tl-sm border border-[var(--border)] bg-[var(--bg-elevated)]/90 px-3 py-2 text-[11.5px] text-[var(--text-muted)]">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--emerald)]" />
              <div className="min-w-0 leading-snug">
                <span className="font-medium text-[var(--text)]">No — excluded</span> unless caused by injury.{" "}
                <span className="font-mono text-[10px] font-semibold text-[var(--emerald)]">p.8</span>
              </div>
            </div>
          </div>
        </button>

        {/* Tile 3: Fanning Dual-PDF Compare Visual (3 cols) */}
        <button
          type="button"
          onMouseMove={handleGlaze}
          onClick={() => onSelectTab?.("compare")}
          style={{ animation: "riseIn 0.5s cubic-bezier(0.22, 1, 0.36, 1) 0.4s both" }}
          className="group bento-tile card-glaze flex flex-col justify-between gap-3 p-5 text-left lg:col-span-3 cursor-pointer"
        >
          <div className="relative z-10 flex items-center justify-between">
            <div>
              <div className="text-[13.5px] font-bold text-[var(--text)]">Compare 2 PDFs</div>
              <div className="text-[11.5px] text-[var(--text-muted)]">Side-by-side diff</div>
            </div>
            <ArrowUpRight className="h-4 w-4 text-[var(--text-subtle)] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--text)]" />
          </div>

          {/* Two mini sheets fanning smoothly apart on hover */}
          <div className="relative z-10 flex h-[74px] items-center justify-center">
            <div className="flex h-[62px] w-[50px] flex-col gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-2 shadow-md transition-transform duration-300 -rotate-6 -mr-3 group-hover:-rotate-12 group-hover:-translate-x-2">
              <div className="h-1.5 w-6 rounded-full bg-[var(--text-muted)]/60" />
              <div className="h-1 w-full rounded-full bg-[var(--border-strong)]" />
              <div className="h-1 w-4/5 rounded-full bg-[var(--border)]" />
              <div className="mt-auto h-1.5 w-full rounded bg-[var(--risk-high-bg)]" />
            </div>
            <div className="flex h-[62px] w-[50px] flex-col gap-1.5 rounded-lg border border-[var(--risk-low-border)] bg-[var(--bg-elevated)] p-2 shadow-lg transition-transform duration-300 rotate-6 -ml-3 group-hover:rotate-12 group-hover:translate-x-2">
              <div className="h-1.5 w-6 rounded-full bg-[var(--emerald)]/80" />
              <div className="h-1 w-full rounded-full bg-[var(--border-strong)]" />
              <div className="h-1 w-3/4 rounded-full bg-[var(--border)]" />
              <div className="mt-auto h-1.5 w-full rounded bg-[var(--emerald-soft)]" />
            </div>
          </div>
        </button>
      </section>

      {/* Quiet recent documents row (only when user has history) */}
      {savedDocs.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-subtle)]">
            <History className="h-3 w-3" />
            Recent:
          </span>
          {savedDocs.slice(0, 4).map((sd) => (
            <div
              key={sd.doc_id}
              className={`inline-flex items-center gap-1.5 rounded-full border py-1 pl-3 pr-1.5 text-[11.5px] backdrop-blur-md transition ${
                activeDocId === sd.doc_id
                  ? "border-[var(--emerald)] bg-[var(--emerald-soft)] text-[var(--text)]"
                  : "border-[var(--border)] bg-[var(--bg-elevated)]/65 text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
              }`}
            >
              <button
                type="button"
                onClick={() => onOpenSaved?.(sd)}
                className="inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="h-3 w-3 shrink-0" />
                <span className="max-w-[180px] truncate font-medium">{sd.filename}</span>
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
