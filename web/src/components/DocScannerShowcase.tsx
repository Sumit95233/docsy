"use client";

import { AlertTriangle, CheckCircle2, FileText, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";

const TICKER_STEPS = [
  "Parsing hierarchical IDs · §2.1 → §9.A.2",
  "Hybrid RRF fusion · BM25 + bge-small-en-v1.5",
  "Flagged room rent cap · 1% SI [2.1]",
  "Verified joint replacement wait · 24 mo [9.A.2]",
  "Abstention check passed · 0 invented citations",
];

export function DocScannerShowcase() {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setStepIdx((i) => (i + 1) % TICKER_STEPS.length);
    }, 2400);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="scanner-3d relative mx-auto w-full max-w-[490px] py-3">
      {/* Stacked back page for depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-3 bottom-6 top-6 right-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/50"
        style={{ transform: "rotate(-3.5deg)" }}
      />

      {/* Active 3D scanned contract page */}
      <div className="scanner-sheet glass-card relative overflow-hidden p-5 sm:p-6">
        {/* Continuous laser scan beam + glow trail */}
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-2xl">
          <div className="scan-beam">
            <div className="scan-glow-trail" />
          </div>
        </div>

        {/* Document chrome header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary)]">
              <FileText className="h-3.5 w-3.5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-[var(--text)]">
                health_insurance_policy.pdf
              </div>
              <div className="font-mono text-[10px] text-[var(--text-subtle)]">
                Page 5 of 19 · 83 clauses indexed
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--risk-low-border)] bg-[var(--risk-low-bg)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--risk-low)]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--emerald)]" />
            SCANNING
          </span>
        </div>

        {/* Real typographic policy clauses with animated pulse highlights */}
        <div className="mt-4 space-y-3 font-sans text-[12px] leading-relaxed text-[var(--text-muted)]">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="rounded bg-[var(--primary-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--primary)]">
                § 2.1
              </span>
              <span className="font-semibold text-[var(--text)]">Room Rent &amp; ICU Limit</span>
            </div>
            <div className="clause-pulse-rose rounded-lg border px-3 py-2 text-[11.5px] text-[var(--text)]">
              Room rent payable is capped at{" "}
              <strong className="font-mono text-[var(--risk-high)]">1% of Sum Insured</strong>{" "}
              per day with proportionate deduction.
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="rounded bg-[var(--primary-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--primary)]">
                § 9.A.2
              </span>
              <span className="font-semibold text-[var(--text)]">Specific Waiting Period</span>
            </div>
            <div className="clause-pulse-amber rounded-lg border px-3 py-2 text-[11.5px] text-[var(--text)]">
              Joint replacement carries a{" "}
              <mark className="docsy-hl">24-month waiting period</mark>{" "}
              unless arising directly from an accident.
            </div>
          </div>

          {/* Faint secondary lines */}
          <div className="space-y-1.5 pt-1 opacity-55">
            <div className="h-2 w-11/12 rounded-full bg-[var(--border-strong)]" />
            <div className="h-2 w-3/4 rounded-full bg-[var(--border)]" />
          </div>
        </div>

        {/* Live telemetry ticker at bottom of sheet */}
        <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)]/80 px-3 py-2 font-mono text-[10.5px]">
          <div className="flex min-w-0 items-center gap-2 text-[var(--text-muted)]">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--emerald)]" />
            <span key={stepIdx} className="truncate animate-fade-up">
              {TICKER_STEPS[stepIdx]}
            </span>
          </div>
          <span className="shrink-0 text-[var(--emerald)]">RRF #1</span>
        </div>
      </div>

      {/* Floating verified badge — bottom left */}
      <div className="animate-float glass-card absolute -bottom-2 -left-4 z-20 flex items-center gap-2 border-[var(--risk-low-border)] px-3 py-2">
        <ShieldCheck className="h-4 w-4 text-[var(--emerald)]" />
        <div className="leading-tight">
          <div className="text-[11px] font-bold text-[var(--text)]">8 / 8 Refusals</div>
          <div className="font-mono text-[9.5px] text-[var(--emerald)]">Zero guessing</div>
        </div>
      </div>

      {/* Floating red-flag badge — top right */}
      <div className="animate-float-alt glass-card absolute -right-3 -top-2 z-20 flex items-center gap-2 border-[var(--risk-high-border)] px-3 py-2">
        <AlertTriangle className="h-4 w-4 text-[var(--risk-high)]" />
        <div className="leading-tight">
          <div className="text-[11px] font-bold text-[var(--text)]">Risk 62 / 100</div>
          <div className="font-mono text-[9.5px] text-[var(--risk-high)]">2 traps flagged</div>
        </div>
      </div>
    </div>
  );
}
