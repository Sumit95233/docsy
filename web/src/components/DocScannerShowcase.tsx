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

type TopicNote = {
  label: string;
  insight: string;
  cite: string;
};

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
  topics: TopicNote[];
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
    topics: [
      {
        label: "Lock-in period",
        insight: "Minimum stay is 6 months before early exit opens.",
        cite: "Page 4 · Clause 7.1",
      },
      {
        label: "Deposit refund",
        insight: "2 months' deposit returned within 15 days of handover.",
        cite: "Page 5 · Clause 8.3",
      },
      {
        label: "Notice window",
        insight: "Written notice required 30 days before vacating.",
        cite: "Page 4 · Clause 7.2",
      },
    ],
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
    topics: [
      {
        label: "Prepayment fee",
        insight: "Zero fee on floating rates; 2% on fixed-rate closure.",
        cite: "Page 11 · Section 14.3",
      },
      {
        label: "Rate reset",
        insight: "Interest rate resets every quarter against benchmark.",
        cite: "Page 6 · Section 5.2",
      },
      {
        label: "Late penalty",
        insight: "2% per month overdue fee applies after a 7-day grace window.",
        cite: "Page 9 · Section 10.4",
      },
    ],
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
    topics: [
      {
        label: "Non-compete",
        insight: "Restricts direct competitor projects for 12 months post-exit.",
        cite: "Page 7 · Clause 11.4",
      },
      {
        label: "Notice period",
        insight: "60 days' notice or salary buyout required on resignation.",
        cite: "Page 3 · Clause 4.1",
      },
      {
        label: "IP rights",
        insight: "Work built on company hours or devices belongs to employer.",
        cite: "Page 8 · Clause 12.1",
      },
    ],
  },
];

const CYCLE_MS = 6200;

export function DocScannerShowcase() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedTopic, setSelectedTopic] = useState<number | null>(null);
  const [typedLen, setTypedLen] = useState(0);
  const [phase, setPhase] = useState<"typing" | "reading" | "answered">("typing");
  const [paused, setPaused] = useState(false);

  const scenario = SCENARIOS[activeIdx];
  const ActiveIcon = scenario.icon;

  // Reset topic preview whenever scenario changes
  useEffect(() => {
    setSelectedTopic(null);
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
    }, 24);

    const answerTimer = setTimeout(() => {
      setPhase("answered");
    }, Math.ceil(q.length / 2) * 24 + 440);

    return () => {
      clearInterval(typeTimer);
      clearTimeout(answerTimer);
    };
  }, [activeIdx, scenario.question]);

  // Auto-cycle scenarios (pauses on hover or while inspecting a topic chip)
  useEffect(() => {
    if (paused || selectedTopic !== null) return;
    const nextTimer = setTimeout(() => {
      setActiveIdx((idx) => (idx + 1) % SCENARIOS.length);
    }, CYCLE_MS);
    return () => clearTimeout(nextTimer);
  }, [activeIdx, paused, selectedTopic]);

  const toneBadge =
    scenario.tone === "amber"
      ? "border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] text-[var(--risk-med)]"
      : scenario.tone === "sapphire"
      ? "border-[var(--risk-med-border)] bg-[var(--primary-soft)] text-[var(--primary)]"
      : "border-[var(--risk-low-border)] bg-[var(--risk-low-bg)] text-[var(--risk-low)]";

  const highlightStyle =
    scenario.tone === "amber"
      ? "bg-[var(--risk-med-bg)] text-[var(--risk-med)] border-b border-[var(--amber)]"
      : scenario.tone === "sapphire"
      ? "bg-[var(--primary-soft)] text-[var(--text)] border-b border-[var(--text-subtle)]"
      : "bg-[var(--risk-low-bg)] text-[var(--risk-low)] border-b border-[var(--emerald)]";

  const stageStep = phase === "typing" ? 0 : phase === "reading" ? 1 : 2;
  const activeTopic = selectedTopic !== null ? scenario.topics[selectedTopic] : null;

  return (
    <div
      className="w-full max-w-[520px] space-y-3"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* Calm, crisp interactive multi-document Q&A card with subtle cursor glaze */}
      <div
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--cx", `${e.clientX - rect.left}px`);
          e.currentTarget.style.setProperty("--cy", `${e.clientY - rect.top}px`);
        }}
        className="glass-card card-glaze relative overflow-hidden p-4 sm:p-5"
      >
        {/* Scenario switcher tabs with minimal bottom progress hairline */}
        <div className="grid grid-cols-3 gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-hover)] p-1">
          {SCENARIOS.map((item, idx) => {
            const Icon = item.icon;
            const isActive = idx === activeIdx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`relative overflow-hidden rounded-lg px-2 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                  isActive
                    ? "bg-[var(--bg-elevated)] text-[var(--text)] shadow-sm ring-1 ring-[var(--border)]"
                    : "text-[var(--text-subtle)] hover:text-[var(--text)]"
                }`}
              >
                <span className="relative z-10 flex items-center justify-center gap-1.5 truncate">
                  <Icon
                    className={`h-3 w-3 shrink-0 ${
                      isActive ? "text-[var(--text)]" : "opacity-65"
                    }`}
                  />
                  <span className="truncate">{item.tabLabel}</span>
                </span>
                {isActive && !paused && selectedTopic === null && (
                  <span
                    key={`${activeIdx}-bar`}
                    className="tab-progress-bar absolute bottom-0 left-0 right-0 h-[1.5px] bg-[var(--text)] opacity-60"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* File header + clean step status */}
        <div className="mt-3 flex items-center justify-between gap-2 px-0.5">
          <div className="flex min-w-0 items-center gap-2">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--primary-soft)] text-[var(--text-muted)]">
              <ActiveIcon className="h-3.5 w-3.5" />
            </div>
            <span className="truncate font-mono text-[11px] font-medium text-[var(--text-muted)]">
              {scenario.fileName}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2 text-[10px] font-medium text-[var(--text-subtle)]">
            {["Ask", "Scan", "Cite"].map((lbl, idx) => (
              <span
                key={lbl}
                className={`inline-flex items-center gap-1 transition-colors duration-200 ${
                  stageStep >= idx || activeTopic ? "text-[var(--emerald)]" : "opacity-45"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full transition-colors duration-200 ${
                    stageStep >= idx || activeTopic ? "bg-[var(--emerald)]" : "bg-[var(--border-strong)]"
                  }`}
                />
                {lbl}
              </span>
            ))}
          </div>
        </div>

        {/* Question bubble */}
        <div
          key={`${scenario.id}-q`}
          className="stage-in mt-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/60 px-3.5 py-2.5"
        >
          <div className="mb-0.5 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[var(--text-subtle)]">
            Question
          </div>
          <p className="min-h-[34px] text-[12.5px] font-medium leading-snug text-[var(--text)]">
            &ldquo;{scenario.question.slice(0, typedLen)}
            {phase === "typing" && <span className="typing-caret" />}
            {phase !== "typing" && <>&rdquo;</>}
          </p>
        </div>

        {/* Answer card (fixed height = 0px layout shift) */}
        <div className="mt-2.5 min-h-[116px]">
          {activeTopic ? (
            <div
              key={`${scenario.id}-topic-${selectedTopic}`}
              className="stage-in flex min-h-[116px] flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-[var(--text)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--emerald)]" />
                  {activeTopic.label}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedTopic(null)}
                  className="text-[10.5px] font-medium text-[var(--text-subtle)] transition hover:text-[var(--text)] cursor-pointer"
                >
                  Back
                </button>
              </div>
              <p className="text-[12.5px] font-medium leading-snug text-[var(--text)]">
                {activeTopic.insight}
              </p>
              <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-2">
                <span className="rounded bg-[var(--primary-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--text)]">
                  {activeTopic.cite}
                </span>
                <span className="text-[10px] text-[var(--text-subtle)]">Extracted from PDF</span>
              </div>
            </div>
          ) : phase !== "answered" ? (
            <div className="flex h-[116px] flex-col justify-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-hover)]/40 px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-[11.5px] font-medium text-[var(--text-muted)]">
                <FileSearch className="h-3.5 w-3.5 animate-pulse text-[var(--text-subtle)]" />
                <span>
                  {phase === "typing"
                    ? "Listening to your question…"
                    : `Checking ${scenario.fileName}…`}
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
              className="stage-in flex min-h-[116px] flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold text-[var(--emerald)]">
                  <CheckCircle2 className="anim-check-pop h-3.5 w-3.5" />
                  Verified answer
                </span>
                <span
                  className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${toneBadge}`}
                >
                  {scenario.statusLabel}
                </span>
              </div>

              <p className="text-[12px] leading-relaxed text-[var(--text-muted)]">
                {scenario.answerBefore}
                <span className={`rounded-[3px] px-1 py-0 font-semibold ${highlightStyle}`}>
                  {scenario.answerHighlight}
                </span>
                {scenario.answerAfter}
              </p>

              <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-2">
                <span className="rounded bg-[var(--primary-soft)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--text)]">
                  {scenario.citation}
                </span>
                <span className="text-[10px] text-[var(--text-subtle)]">
                  Linked to PDF page
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Clickable topic chips */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {scenario.topics.map((topic, idx) => {
            const isChipActive = selectedTopic === idx;
            return (
              <button
                key={`${scenario.id}-${topic.label}`}
                type="button"
                onClick={() => setSelectedTopic(isChipActive ? null : idx)}
                className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-medium transition cursor-pointer ${
                  isChipActive
                    ? "border-[var(--text)] bg-[var(--text)] text-[var(--bg)]"
                    : "border-[var(--border)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
                }`}
              >
                {topic.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Subtle 3-column caption strip — zero heavy boxes */}
      <div className="grid grid-cols-3 gap-3 px-1">
        <div className="flex items-center gap-2">
          <GitCompareArrows className="h-3.5 w-3.5 shrink-0 text-[var(--text-subtle)]" />
          <div className="min-w-0 leading-tight">
            <div className="text-[11px] font-semibold text-[var(--text)]">Compare</div>
            <div className="text-[10px] text-[var(--text-subtle)]">Side-by-side</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--text-subtle)]" />
          <div className="min-w-0 leading-tight">
            <div className="text-[11px] font-semibold text-[var(--text)]">Auto Facts</div>
            <div className="text-[10px] text-[var(--text-subtle)]">Dates &amp; fees</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--emerald)]" />
          <div className="min-w-0 leading-tight">
            <div className="text-[11px] font-semibold text-[var(--text)]">Honest AI</div>
            <div className="text-[10px] text-[var(--text-subtle)]">Never guesses</div>
          </div>
        </div>
      </div>
    </div>
  );
}
