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
import { useEffect, useRef, useState } from "react";
import type { SavedDocRecord, ViewId } from "@/lib/types";

interface Scenario {
  id: string;
  label: string;
  dropHint: string;
  score: number;
  status: string;
  tone: "amber" | "emerald" | "rose" | "sky";
  bars: { label: string; value: string; pct: number; tone: "high" | "med" | "low" }[];
  question: string;
  lang: string;
  answerLead: string;
  answerRest: string;
  page: string;
  docALabel: string;
  docBLabel: string;
  diffs: string;
  aTag: string;
  bTag: string;
}

const HERO_BADGES = [
  "Instant 0–100 Risk Score · No Guessing",
  "Exact Page Proof · English, Hindi & Hinglish",
  "Smart AI PDF Reader · Built for Everyday Use",
];

const SCENARIOS: Scenario[] = [
  {
    id: "insurance",
    label: "Insurance",
    dropHint: "Drop a health insurance policy…",
    score: 62,
    status: "Caution",
    tone: "amber",
    bars: [
      { label: "Room rent cap", value: "1% / day", pct: 84, tone: "high" },
      { label: "Waiting period", value: "24 mo", pct: 64, tone: "med" },
    ],
    question: "Kya dental cover hai?",
    lang: "Hinglish",
    answerLead: "No — excluded",
    answerRest: "unless caused by an accident.",
    page: "p.8",
    docALabel: "Old Plan",
    docBLabel: "New Plan",
    diffs: "3 diffs",
    aTag: "No dental",
    bTag: "+ ₹15k",
  },
  {
    id: "lease",
    label: "Lease",
    dropHint: "Drop a rental lease agreement…",
    score: 78,
    status: "Fair",
    tone: "emerald",
    bars: [
      { label: "Lock-in period", value: "11 mo", pct: 52, tone: "med" },
      { label: "Deposit refund", value: "30 days", pct: 32, tone: "low" },
    ],
    question: "Deposit kab wapas milega?",
    lang: "Hinglish",
    answerLead: "30 days",
    answerRest: "after keys are handed over.",
    page: "p.4",
    docALabel: "Draft v1",
    docBLabel: "Draft v2",
    diffs: "2 diffs",
    aTag: "10% hike",
    bTag: "5% hike",
  },
  {
    id: "loan",
    label: "Loan",
    dropHint: "Drop a home or personal loan PDF…",
    score: 46,
    status: "High risk",
    tone: "rose",
    bars: [
      { label: "Foreclosure fee", value: "4%", pct: 90, tone: "high" },
      { label: "Late penalty", value: "2% / mo", pct: 76, tone: "high" },
    ],
    question: "Early close pe fine hai?",
    lang: "Hinglish",
    answerLead: "Yes — 4% fee",
    answerRest: "on remaining loan balance.",
    page: "p.6",
    docALabel: "Bank A",
    docBLabel: "Bank B",
    diffs: "4 diffs",
    aTag: "4% fee",
    bTag: "0% fee",
  },
  {
    id: "offer",
    label: "Offer",
    dropHint: "Drop a job offer letter or NDA…",
    score: 74,
    status: "Review",
    tone: "sky",
    bars: [
      { label: "Non-compete", value: "12 mo", pct: 68, tone: "med" },
      { label: "Notice period", value: "60 days", pct: 58, tone: "med" },
    ],
    question: "Job chhod ke freelance?",
    lang: "Hinglish",
    answerLead: "12-mo limit",
    answerRest: "with direct competitors only.",
    page: "p.7",
    docALabel: "Offer v1",
    docBLabel: "Offer v2",
    diffs: "3 diffs",
    aTag: "90-day",
    bTag: "60-day",
  },
];

const TONE_HEX: Record<Scenario["tone"], string> = {
  amber: "#f59e0b",
  emerald: "#10b981",
  rose: "#f43f5e",
  sky: "#38bdf8",
};

const TONE_PILL: Record<Scenario["tone"], string> = {
  amber: "border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] text-[var(--risk-med)]",
  emerald: "border-[var(--risk-low-border)] bg-[var(--risk-low-bg)] text-[var(--risk-low)]",
  rose: "border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] text-[var(--risk-high)]",
  sky: "tone-sky-pill",
};

function useTweenNumber(target: number, duration = 520) {
  const [val, setVal] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    const startVal = currentRef.current;
    if (startVal === target) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      currentRef.current = target;
      setVal(target);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = Math.round(startVal + (target - startVal) * eased);
      currentRef.current = next;
      setVal(next);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return val;
}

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
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [autoPaused, setAutoPaused] = useState(false);
  const [badgeIdx, setBadgeIdx] = useState(0);
  const [replyReady, setReplyReady] = useState(true);

  const scenario = SCENARIOS[scenarioIdx];
  const displayScore = useTweenNumber(scenario.score, 540);

  // Subtle top capability badge rotation
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setBadgeIdx((v) => (v + 1) % HERO_BADGES.length);
    }, 4400);
    return () => window.clearInterval(id);
  }, []);

  // Gentle auto-cycling scenario showcase (pauses on user interaction/hover)
  useEffect(() => {
    if (autoPaused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      setScenarioIdx((v) => (v + 1) % SCENARIOS.length);
    }, 5800);
    return () => window.clearInterval(id);
  }, [autoPaused]);

  // Crisp brief typing pulse whenever the active scenario changes
  const firstMount = useRef(true);
  useEffect(() => {
    if (firstMount.current) {
      firstMount.current = false;
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setReplyReady(true);
      return;
    }
    setReplyReady(false);
    const id = window.setTimeout(() => setReplyReady(true), 380);
    return () => window.clearTimeout(id);
  }, [scenarioIdx]);

  // 3D perspective tilt + specular glare tracking
  const handleTiltMove = (e: React.MouseEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty("--cx", `${x}px`);
    el.style.setProperty("--cy", `${y}px`);
    const nx = x / rect.width - 0.5;
    const ny = y / rect.height - 0.5;
    el.style.setProperty("--rx", `${(-ny * 5.2).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${(nx * 5.6).toFixed(2)}deg`);
  };

  const handleTiltLeave = (e: React.MouseEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  const handleFiles = (files: FileList | null) => {
    if (!files || !files[0]) return;
    if (!files[0].name.toLowerCase().endsWith(".pdf")) return;
    onUploadFile(files[0]);
  };

  // Larger, ultra-crisp 86px SVG gauge geometry
  const r = 35;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - scenario.score / 100);
  const strokeHex = TONE_HEX[scenario.tone];

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-64px)] max-w-6xl flex-col justify-center gap-5 px-4 py-4 sm:gap-6 sm:px-6 lg:px-8">
      {/* === Centered Keynote Hero Stage === */}
      <section className="mx-auto flex w-full max-w-3xl flex-col items-center text-center">
        <div className="anim-rise-1 hero-pill-gleam inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)]/75 px-3.5 py-1 text-[11.5px] font-medium text-[var(--text-muted)] backdrop-blur-md">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--emerald)] shadow-[0_0_8px_rgba(16,185,129,0.9)]" />
          </span>
          <span key={badgeIdx} className="stage-in">
            {HERO_BADGES[badgeIdx]}
          </span>
        </div>

        <div className="hero-headline-stage">
          <h1 className="anim-rise-2 font-display mt-3.5 text-[40px] font-extrabold leading-[1.02] tracking-[-0.042em] text-[var(--text)] sm:text-[56px]">
            Understand any PDF
            <br />
            <span className="hero-accent-text">before you sign.</span>
          </h1>
        </div>

        <p className="anim-rise-3 mt-3 max-w-xl text-[14.5px] leading-relaxed text-[var(--text-muted)] sm:text-[15.5px]">
          Drop a policy, lease, loan, or offer letter. Get hidden risks, plain answers, and exact page proof — in seconds.
        </p>

        {/* Sculpted Command Dropzone with animated orbiting emerald-cyan light comet */}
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
          className={`group anim-rise-4 command-dropbar mt-5 flex w-full max-w-2xl cursor-pointer flex-col items-center justify-between gap-3.5 rounded-2xl p-2.5 pl-4 sm:flex-row ${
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
            <div className="drop-icon-float flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-sky-500/10 text-[var(--emerald)] ring-1 ring-emerald-500/30 shadow-[0_0_24px_rgba(16,185,129,0.16)] transition-transform duration-200 group-hover:scale-105">
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Upload className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <div
                key={dragging ? "drag" : loading ? "load" : scenario.id}
                className="stage-in truncate text-[14px] font-semibold text-[var(--text)]"
              >
                {loading
                  ? "Reading your PDF…"
                  : dragging
                    ? "Release to scan instantly"
                    : scenario.dropHint}
              </div>
              <div className="text-[11.5px] text-[var(--text-subtle)]">
                Public digital PDFs · Max 25 MB · Private &amp; fast
              </div>
            </div>
          </div>

          <span className="auth-cta-btn inline-flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl px-6 text-[13.5px] font-semibold sm:w-auto">
            Upload PDF
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
          </span>
        </div>

        {/* Sample trigger + Live interactive scenario selector */}
        <div className="anim-rise-4 mt-3.5 flex flex-wrap items-center justify-center gap-2 text-[12px]">
          {sampleAvailable && (
            <button
              type="button"
              disabled={loading}
              onClick={onLoadSample}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)]/80 px-3.5 font-semibold text-[var(--text)] backdrop-blur-md transition hover:border-emerald-500/55 hover:bg-[var(--emerald-soft)] hover:shadow-[0_0_20px_rgba(16,185,129,0.16)] cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-[var(--emerald)]" />
              )}
              Try sample health policy
            </button>
          )}

          <span className="mx-1 hidden h-4 w-px bg-[var(--border-strong)] sm:inline-block" />

          <div
            role="tablist"
            aria-label="Preview document type"
            className="inline-flex items-center gap-0.5 rounded-full border border-[var(--border)] bg-[var(--bg-elevated)]/65 p-0.5 backdrop-blur-md"
          >
            {SCENARIOS.map((sc, i) => {
              const active = i === scenarioIdx;
              return (
                <button
                  key={sc.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setScenarioIdx(i);
                    setAutoPaused(true);
                  }}
                  className={`relative overflow-hidden rounded-full px-3 py-1 text-[11.5px] font-semibold transition cursor-pointer ${
                    active
                      ? "bg-[var(--cta-bg)] text-[var(--cta-fg)] shadow-sm"
                      : "text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {sc.label}
                  {active && !autoPaused && (
                    <span
                      key={scenarioIdx}
                      className="scenario-progress pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-emerald-400"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="mt-3 rounded-xl border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] px-4 py-2 text-xs font-medium text-[var(--risk-high)]">
            {error}
          </div>
        )}
      </section>

      {/* === 3 Live 3D-Tilt Morphing Glass Showcase Tiles === */}
      <section
        onMouseEnter={() => setAutoPaused(true)}
        onMouseLeave={() => setAutoPaused(false)}
        className="grid gap-4 lg:grid-cols-12"
      >
        {/* Tile 1: Live Animated Safety Gauge (5 cols) */}
        <div
          style={{ animation: "riseIn 0.52s cubic-bezier(0.22, 1, 0.36, 1) 0.22s both" }}
          className="lg:col-span-5"
        >
        <button
          type="button"
          onMouseMove={handleTiltMove}
          onMouseLeave={handleTiltLeave}
          onClick={() => onSelectTab?.("risk")}
          className="group bento-tile card-glaze flex h-full min-h-[168px] w-full flex-col justify-between gap-3.5 p-5 text-left cursor-pointer"
        >
          <div className="relative z-10 flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-bold text-[var(--text)]">Spot Hidden Risks</span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider transition-colors duration-300 ${TONE_PILL[scenario.tone]}`}
                >
                  {scenario.status}
                </span>
              </div>
              <div className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
                {scenario.label} safety score · instant scan
              </div>
            </div>
            <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-subtle)] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--text)]" />
          </div>

          <div className="relative z-10 flex items-center gap-5">
            {/* Spacious 86px glowing radial SVG gauge — zero cramping inside! */}
            <div className="relative flex h-[86px] w-[86px] shrink-0 items-center justify-center">
              <svg
                width="86"
                height="86"
                viewBox="0 0 86 86"
                className="-rotate-90"
                style={{ filter: `drop-shadow(0 0 10px ${strokeHex}44)` }}
              >
                <circle
                  cx="43"
                  cy="43"
                  r={r}
                  fill="none"
                  stroke="var(--border-strong)"
                  strokeWidth="6.5"
                />
                <circle
                  cx="43"
                  cy="43"
                  r={r}
                  fill="none"
                  stroke={strokeHex}
                  strokeWidth="6.5"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={offset}
                  className="transition-[stroke-dashoffset,stroke] duration-700 ease-out"
                />
              </svg>
              <div className="absolute flex flex-col items-center leading-none">
                <span className="font-display text-[24px] font-extrabold tabular-nums text-[var(--text)]">
                  {displayScore}
                </span>
                <span className="mt-0.5 font-mono text-[9.5px] font-medium text-[var(--text-subtle)]">
                  / 100
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-3">
              {scenario.bars.map((bar) => {
                const barColor =
                  bar.tone === "high"
                    ? "bg-[var(--risk-high)]"
                    : bar.tone === "low"
                      ? "bg-[var(--emerald)]"
                      : "bg-[var(--amber)]";
                const textColor =
                  bar.tone === "high"
                    ? "text-[var(--risk-high)]"
                    : bar.tone === "low"
                      ? "text-[var(--risk-low)]"
                      : "text-[var(--risk-med)]";
                return (
                  <div key={bar.label} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11.5px]">
                      <span className="truncate font-semibold text-[var(--text)]">{bar.label}</span>
                      <span className={`shrink-0 font-mono text-[11px] font-bold ${textColor}`}>
                        {bar.value}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--border)]">
                      <div
                        className={`h-full rounded-full ${barColor} transition-all duration-700 ease-out`}
                        style={{ width: `${bar.pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </button>
        </div>

        {/* Tile 2: Live Animated Hinglish Q&A Showcase (4 cols) */}
        <div
          style={{ animation: "riseIn 0.52s cubic-bezier(0.22, 1, 0.36, 1) 0.3s both" }}
          className="lg:col-span-4"
        >
        <button
          type="button"
          onMouseMove={handleTiltMove}
          onMouseLeave={handleTiltLeave}
          onClick={() => onSelectTab?.("ask")}
          className="group bento-tile card-glaze flex h-full min-h-[168px] w-full flex-col justify-between gap-3 p-5 text-left cursor-pointer"
        >
          <div className="relative z-10 flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-bold text-[var(--text)]">Ask in Any Language</span>
                <span className="rounded-full border border-[var(--border-strong)] bg-[var(--surface-hover)] px-2 py-0.5 text-[9.5px] font-semibold text-[var(--text-muted)]">
                  {scenario.lang}
                </span>
              </div>
              <div className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
                Every answer cites the exact page
              </div>
            </div>
            <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-subtle)] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--text)]" />
          </div>

          <div className="relative z-10 flex flex-col gap-2">
            <div
              key={`q-${scenario.id}`}
              className="stage-in ml-auto w-fit max-w-[84%] rounded-2xl rounded-tr-sm bg-[var(--cta-bg)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--cta-fg)] shadow-sm"
            >
              {scenario.question}
            </div>

            <div className="flex min-h-[48px] items-start gap-2 rounded-2xl rounded-tl-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)]/88 px-3 py-2 text-[11.5px] text-[var(--text-muted)] shadow-sm">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--emerald)]" />
              {replyReady ? (
                <div key={`a-${scenario.id}`} className="stage-in min-w-0 leading-snug">
                  <span className="font-semibold text-[var(--text)]">{scenario.answerLead}</span>{" "}
                  <span>{scenario.answerRest}</span>{" "}
                  <span className="ml-1 inline-flex items-center rounded-md bg-[var(--emerald-soft)] px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-[var(--emerald)] ring-1 ring-emerald-500/25">
                    {scenario.page}
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1 pt-1.5" aria-label="Thinking">
                  <span className="typing-dot h-1.5 w-1.5 rounded-full bg-[var(--emerald)]" />
                  <span className="typing-dot typing-dot-2 h-1.5 w-1.5 rounded-full bg-[var(--emerald)]" />
                  <span className="typing-dot typing-dot-3 h-1.5 w-1.5 rounded-full bg-[var(--emerald)]" />
                </div>
              )}
            </div>
          </div>
        </button>
        </div>

        {/* Tile 3: Bold 3D Fanning Dual-PDF Compare Visual (3 cols) */}
        <div
          style={{ animation: "riseIn 0.52s cubic-bezier(0.22, 1, 0.36, 1) 0.38s both" }}
          className="lg:col-span-3"
        >
        <button
          type="button"
          onMouseMove={handleTiltMove}
          onMouseLeave={handleTiltLeave}
          onClick={() => onSelectTab?.("compare")}
          className="group bento-tile card-glaze flex h-full min-h-[168px] w-full flex-col justify-between gap-2.5 p-5 text-left cursor-pointer"
        >
          <div className="relative z-10 flex items-start justify-between gap-2">
            <div>
              <div className="text-[14px] font-bold text-[var(--text)]">Compare 2 PDFs</div>
              <div className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
                Side-by-side difference
              </div>
            </div>
            <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-subtle)] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--text)]" />
          </div>

          <div className="relative z-10 flex h-[92px] items-center justify-center">
            {/* Sheet A */}
            <div className="flex h-[82px] w-[76px] -mr-4 -rotate-6 flex-col justify-between rounded-xl border border-[var(--border-strong)] bg-[var(--surface-solid)] p-2.5 shadow-lg transition-transform duration-300 group-hover:-rotate-12 group-hover:-translate-x-3">
              <div className="flex items-center justify-between">
                <span className="text-[8.5px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {scenario.docALabel}
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="h-1 w-full rounded-full bg-[var(--border-strong)]" />
                <div className="h-1 w-4/5 rounded-full bg-[var(--border-strong)]" />
              </div>
              <div className="truncate rounded-md bg-[var(--risk-high-bg)] px-1.5 py-0.5 text-[8.5px] font-bold text-[var(--risk-high)] ring-1 ring-rose-500/20">
                − {scenario.aTag}
              </div>
            </div>

            {/* Center glowing delta pill */}
            <span className="relative z-20 rounded-full border border-emerald-500/35 bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[9px] font-bold text-[var(--emerald)] shadow-[0_0_16px_rgba(16,185,129,0.28)]">
              {scenario.diffs}
            </span>

            {/* Sheet B */}
            <div className="flex h-[82px] w-[76px] -ml-4 rotate-6 flex-col justify-between rounded-xl border border-emerald-500/35 bg-[var(--surface-solid)] p-2.5 shadow-xl transition-transform duration-300 group-hover:rotate-12 group-hover:translate-x-3">
              <div className="flex items-center justify-between">
                <span className="text-[8.5px] font-bold uppercase tracking-wider text-[var(--emerald)]">
                  {scenario.docBLabel}
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="h-1 w-full rounded-full bg-[var(--border-strong)]" />
                <div className="h-1 w-3/4 rounded-full bg-[var(--border-strong)]" />
              </div>
              <div className="truncate rounded-md bg-[var(--emerald-soft)] px-1.5 py-0.5 text-[8.5px] font-bold text-[var(--emerald)] ring-1 ring-emerald-500/25">
                + {scenario.bTag}
              </div>
            </div>
          </div>
        </button>
        </div>
      </section>

      {/* Quiet recent documents row (only when user has history) */}
      {savedDocs.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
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
