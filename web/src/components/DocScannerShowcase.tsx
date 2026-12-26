"use client";

import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  Languages,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";

const TICKER_STEPS = [
  { label: "Checking room rent & hidden caps…", badge: "§ 2.1", tone: "rose" },
  { label: "Checking waiting periods & exclusions…", badge: "§ 9.A.2", tone: "amber" },
  { label: "Matching every answer to its PDF page…", badge: "Page 5", tone: "emerald" },
  { label: "Ready — ask questions in plain language", badge: "Verified", tone: "emerald" },
] as const;

export function DocScannerShowcase() {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setStepIdx((i) => (i + 1) % TICKER_STEPS.length);
    }, 2600);
    return () => clearInterval(id);
  }, []);

  const current = TICKER_STEPS[stepIdx];
  const badgeClasses =
    current.tone === "rose"
      ? "border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] text-[var(--risk-high)]"
      : current.tone === "amber"
      ? "border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] text-[var(--risk-med)]"
      : "border-[var(--risk-low-border)] bg-[var(--risk-low-bg)] text-[var(--risk-low)]";

  return (
    <div className="w-full max-w-[520px] space-y-3">
      {/* Clean single-plane glass document preview — zero floating/overlapping badges */}
      <div className="glass-card relative overflow-hidden p-4 sm:p-5">
        {/* Subtle laser scan beam sweeping gently behind/across card */}
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[18px] opacity-65">
          <div className="scan-beam">
            <div className="scan-glow-trail" />
          </div>
        </div>

        {/* Document header bar */}
        <div className="relative z-10 flex items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-[13px] font-semibold text-[var(--text)]">
                health_insurance_policy.pdf
              </div>
              <div className="text-[11px] text-[var(--text-subtle)]">
                Sample policy · Page 5 of 19
              </div>
            </div>
          </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--risk-low-border)] bg-[var(--risk-low-bg)] px-2.5 py-1 text-[10.5px] font-semibold text-[var(--risk-low)]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--emerald)]" />
            Live Scan
          </span>
        </div>

        {/* Two crisp, human-readable clause cards with generous spacing */}
        <div className="relative z-10 mt-3.5 space-y-2.5">
          <div className="clause-pulse-rose rounded-xl border border-l-[3px] border-l-[var(--risk-high)] px-3.5 py-2.5">
            <div className="mb-1 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11.5px] font-semibold text-[var(--text)]">
                <span className="rounded bg-[var(--risk-high-bg)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--risk-high)]">
                  § 2.1
                </span>
                Room Rent Limit
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-[10.5px] font-semibold text-[var(--risk-high)]">
                <AlertTriangle className="h-3 w-3" />
                High risk
              </span>
            </div>
            <p className="text-[12px] leading-snug text-[var(--text-muted)]">
              Room rent capped at{" "}
              <strong className="font-semibold text-[var(--text)]">1% of Sum Insured</strong> per
              day — extra hospital bills may fall on you.
            </p>
          </div>

          <div className="clause-pulse-amber rounded-xl border border-l-[3px] border-l-[var(--amber)] px-3.5 py-2.5">
            <div className="mb-1 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[11.5px] font-semibold text-[var(--text)]">
                <span className="rounded bg-[var(--risk-med-bg)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--risk-med)]">
                  § 9.A.2
                </span>
                Waiting Period
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-[10.5px] font-semibold text-[var(--risk-med)]">
                <Sparkles className="h-3 w-3" />
                Watch out
              </span>
            </div>
            <p className="text-[12px] leading-snug text-[var(--text-muted)]">
              Joint replacement has a{" "}
              <mark className="docsy-hl">24-month wait</mark> unless caused directly by an accident.
            </p>
          </div>
        </div>

        {/* Dedicated status ticker footer — strictly in normal flow */}
        <div className="relative z-10 mt-3.5 flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/90 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2 text-[11.5px] text-[var(--text-muted)]">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--emerald)]" />
            <span key={stepIdx} className="truncate animate-fade-up">
              {current.label}
            </span>
          </div>
          <span
            className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${badgeClasses}`}
          >
            {current.badge}
          </span>
        </div>
      </div>

      {/* Clean 3-column summary row BELOW the card — zero overlap guaranteed */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="glass-card px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-[var(--text-subtle)]">
            <AlertTriangle className="h-3 w-3 shrink-0 text-[var(--risk-high)]" />
            <span>Risk Score</span>
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="font-display text-[15px] font-extrabold text-[var(--text)]">62</span>
            <span className="text-[10.5px] text-[var(--text-subtle)]">/ 100 · 2 flags</span>
          </div>
        </div>

        <div className="glass-card px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-[var(--text-subtle)]">
            <ShieldCheck className="h-3 w-3 shrink-0 text-[var(--emerald)]" />
            <span>Proof First</span>
          </div>
          <div className="mt-1 truncate text-[12.5px] font-bold text-[var(--text)]">
            No guessing
          </div>
        </div>

        <div className="glass-card px-3 py-2.5">
          <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-[var(--text-subtle)]">
            <Languages className="h-3 w-3 shrink-0 text-[var(--primary)]" />
            <span>Ask In</span>
          </div>
          <div className="mt-1 truncate text-[12.5px] font-bold text-[var(--text)]">
            EN · HI · Hinglish
          </div>
        </div>
      </div>
    </div>
  );
}
