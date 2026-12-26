"use client";

import {
  Briefcase,
  CheckCircle2,
  FileSearch,
  GitCompareArrows,
  Home,
  Landmark,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";

type DemoScenario = {
  id: string;
  tabLabel: string;
  fileName: string;
  icon: typeof Home;
  question: string;
  answerBefore: string;
  answerHighlight: string;
  answerAfter: string;
  citation: string;
  statusLabel: string;
  tone: "emerald" | "amber" | "sapphire";
  tags: string[];
};

const SCENARIOS: DemoScenario[] = [
  {
    id: "lease",
    tabLabel: "Rental Lease",
    fileName: "apartment_lease_2026.pdf",
    icon: Home,
    question: "Can I move out after 6 months without losing my deposit?",
    answerBefore: "Yes — after the ",
    answerHighlight: "6-month lock-in",
    answerAfter: ", give 30 days' written notice to claim a full deposit refund.",
    citation: "Page 4 · Clause 7.2",
    statusLabel: "Clear to know",
    tone: "emerald",
    tags: ["Lock-in period", "Deposit refund", "Notice window"],
  },
  {
    id: "loan",
    tabLabel: "Loan Terms",
    fileName: "home_loan_agreement.pdf",
    icon: Landmark,
    question: "Is there any fee if I close my loan early?",
    answerBefore: "Floating-rate loans have ",
    answerHighlight: "0% prepayment fee",
    answerAfter: "; fixed-rate terms may charge 2% on the remaining balance.",
    citation: "Page 11 · Section 14.3",
    statusLabel: "Key term found",
    tone: "sapphire",
    tags: ["Prepayment fee", "Rate reset", "Late penalty"],
  },
  {
    id: "offer",
    tabLabel: "Offer & NDA",
    fileName: "offer_letter_terms.pdf",
    icon: Briefcase,
    question: "Kya job chhodne ke baad freelance kar sakta hoon?",
    answerBefore: "Check carefully — a ",
    answerHighlight: "12-month non-compete",
    answerAfter: " restricts similar work with direct competitors after exit.",
    citation: "Page 7 · Clause 11.4",
    statusLabel: "Read carefully",
    tone: "amber",
    tags: ["Non-compete", "Notice period", "IP rights"],
  },
];

const CYCLE_MS = 6000;

export function DocScannerShowcase() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [typedLen, setTypedLen] = useState(0);
  const [phase, setPhase] = useState<"typing" | "reading" | "answered">("typing");
  const [paused, setPaused] = useState(false);

  const scenario = SCENARIOS[activeIdx];
  const ActiveIcon = scenario.icon;

  // Typewriter + Reading -> Answered reveal sequence
  useEffect(() => {
    setTypedLen(0);
    setPhase("typing");

    const q = scenario.question;
    let i = 0;
    const typeTimer = setInterval(() => {
      i += 2;
      if (i >= q.length) {
        setTypedLen(q.length);
        clearInterval(typeTimer);
        setPhase("reading");
      } else {
        setTypedLen(i);
      }
    }, 26);

    const answerTimer = setTimeout(() => {
      setPhase("answered");
    }, Math.ceil(q.length / 2) * 26 + 480);

    return () => {
      clearInterval(typeTimer);
      clearTimeout(answerTimer);
    };
  }, [activeIdx, scenario.question]);

  // Smooth auto-cycle across document scenarios (pauses on hover)
  useEffect(() => {
    if (paused) return;
    const nextTimer = setTimeout(() => {
      setActiveIdx((idx) => (idx + 1) % SCENARIOS.length);
    }, CYCLE_MS);
    return () => clearTimeout(nextTimer);
  }, [activeIdx, paused]);

  const selectTab = (idx: number) => {
    setActiveIdx(idx);
  };

  const toneBadge =
    scenario.tone === "amber"
      ? "border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] text-[var(--risk-med)]"
      : scenario.tone === "sapphire"
      ? "border-blue-400/35 bg-[var(--primary-soft)] text-[var(--primary)]"
      : "border-[var(--risk-low-border)] bg-[var(--risk-low-bg)] text-[var(--risk-low)]";

  const highlightStyle =
    scenario.tone === "amber"
      ? "bg-[var(--risk-med-bg)] text-[var(--risk-med)] border border-[var(--risk-med-border)]"
      : scenario.tone === "sapphire"
      ? "bg-[var(--primary-soft)] text-[var(--primary)] border border-blue-400/30"
      : "bg-[var(--risk-low-bg)] text-[var(--risk-low)] border border-[var(--risk-low-border)]";

  const stageStep = phase === "typing" ? 0 : phase === "reading" ? 1 : 2;

  return (
    <div
      className="w-full max-w-[520px] space-y-3"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Interactive multi-document live Q&A stage */}
      <div className="glass-card relative overflow-hidden p-4 sm:p-5">
        {/* Soft background sweep beam */}
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[18px] opacity-40">
          <div className="scan-beam">
            <div className="scan-glow-trail" />
          </div>
        </div>

        {/* Scenario switcher tabs with live progress underline */}
        <div className="relative z-10 grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/85 p-1">
          {SCENARIOS.map((item, idx) => {
            const Icon = item.icon;
            const isActive = idx === activeIdx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(idx)}
                className={`relative overflow-hidden rounded-lg px-2 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                  isActive
                    ? "bg-[var(--surface-solid)] text-[var(--text)] shadow-sm ring-1 ring-[var(--border-strong)]"
                    : "text-[var(--text-subtle)] hover:text-[var(--text-muted)]"
                }`}
              >
                <span className="relative z-10 flex items-center justify-center gap-1.5 truncate">
                  <Icon
                    className={`h-3 w-3 shrink-0 ${
                      isActive ? "text-[var(--emerald)]" : "opacity-75"
                    }`}
                  />
                  <span className="truncate">{item.tabLabel}</span>
                </span>
                {isActive && !paused && (
                  <span
                    key={`${activeIdx}-bar`}
                    className="tab-progress-bar absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[var(--primary)] to-[var(--emerald)]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* File header + live 3-step indicator */}
        <div className="relative z-10 mt-3 flex items-center justify-between gap-2 px-0.5">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary)]">
              <ActiveIcon className="h-3.5 w-3.5" />
            </div>
            <span className="truncate font-mono text-[11px] font-medium text-[var(--text-muted)]">
              {scenario.fileName}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 text-[10px] font-medium text-[var(--text-subtle)]">
            {["Ask", "Scan", "Cite"].map((lbl, idx) => (
              <span
                key={lbl}
                className={`inline-flex items-center gap-1 transition-colors duration-300 ${
                  stageStep >= idx ? "text-[var(--emerald)]" : "opacity-50"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 ${
                    stageStep >= idx ? "bg-[var(--emerald)]" : "bg-[var(--border-strong)]"
                  }`}
                />
                {lbl}
              </span>
            ))}
          </div>
        </div>

        {/* Live typed question bubble */}
        <div
          key={`${scenario.id}-q`}
          className="stage-in relative z-10 mt-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]/95 px-3.5 py-2.5"
        >
          <div className="mb-1 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
            You ask
          </div>
          <p className="min-h-[36px] text-[12.5px] font-medium leading-snug text-[var(--text)]">
            &ldquo;{scenario.question.slice(0, typedLen)}
            {phase === "typing" && <span className="typing-caret" />}
            {phase !== "typing" && <>&rdquo;</>}
          </p>
        </div>

        {/* Animated DocSy response area (fixed min height prevents any layout shift) */}
        <div className="relative z-10 mt-2.5 min-h-[128px]">
          {phase !== "answered" ? (
            <div className="flex h-[128px] flex-col justify-center gap-2.5 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)]/70 px-3.5 py-3">
              <div className="flex items-center gap-2 text-[11.5px] font-medium text-[var(--text-muted)]">
                <FileSearch className="h-3.5 w-3.5 animate-pulse text-[var(--primary)]" />
                <span>
                  {phase === "typing"
                    ? "Listening to your question…"
                    : `Checking ${scenario.fileName} for exact proof…`}
                </span>
              </div>
              <div className="space-y-2">
                <div className="h-2 w-11/12 animate-pulse rounded-full bg-[var(--border-strong)]" />
                <div className="h-2 w-3/4 animate-pulse rounded-full bg-[var(--border)]" />
              </div>
            </div>
          ) : (
            <div
              key={`${scenario.id}-a`}
              className="stage-in flex min-h-[128px] flex-col justify-between rounded-xl border border-[var(--border)] border-l-[3px] border-l-[var(--emerald)] bg-[var(--bg-elevated)]/90 px-3.5 py-3"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-[var(--emerald)]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  DocSy Answer
                </span>
                <span
                  className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${toneBadge}`}
                >
                  {scenario.statusLabel}
                </span>
              </div>

              <p className="text-[12px] leading-relaxed text-[var(--text-muted)]">
                {scenario.answerBefore}
                <span className={`rounded px-1.5 py-0.5 font-semibold ${highlightStyle}`}>
                  {scenario.answerHighlight}
                </span>
                {scenario.answerAfter}
              </p>

              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-2">
                <span className="rounded bg-[var(--primary-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--primary)]">
                  {scenario.citation}
                </span>
                <span className="text-[10px] text-[var(--text-subtle)]">
                  Verified directly in PDF
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Click-feel extracted topic chips */}
        <div className="relative z-10 mt-3 flex flex-wrap items-center gap-1.5">
          {scenario.tags.map((tag) => (
            <span
              key={`${scenario.id}-${tag}`}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[10.5px] font-medium text-[var(--text-muted)]"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Clean 3-column capability strip BELOW the stage — zero overlap guaranteed */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="glass-card px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-[var(--text-subtle)]">
            <GitCompareArrows className="h-3 w-3 shrink-0 text-[var(--primary)]" />
            <span>Compare</span>
          </div>
          <div className="mt-1 truncate text-[12px] font-bold text-[var(--text)]">
            2 PDFs side-by-side
          </div>
        </div>

        <div className="glass-card px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-[var(--text-subtle)]">
            <Sparkles className="h-3 w-3 shrink-0 text-[var(--amber)]" />
            <span>Auto Facts</span>
          </div>
          <div className="mt-1 truncate text-[12px] font-bold text-[var(--text)]">
            Dates, caps &amp; fees
          </div>
        </div>

        <div className="glass-card px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-[var(--text-subtle)]">
            <ShieldCheck className="h-3 w-3 shrink-0 text-[var(--emerald)]" />
            <span>Honest AI</span>
          </div>
          <div className="mt-1 truncate text-[12px] font-bold text-[var(--text)]">
            Never guesses
          </div>
        </div>
      </div>
    </div>
  );
}
