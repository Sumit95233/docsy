"use client";

import { CalendarClock, Coins, Hash, Percent } from "lucide-react";
import { useState } from "react";
import { findClauseForRef } from "@/lib/export";
import type { ClauseItem, DrawerTarget, KeyFactsResponse } from "@/lib/types";

export function KeyFactsStrip({
  facts,
  clauses,
  onInspect,
}: {
  facts: KeyFactsResponse | null;
  clauses: ClauseItem[];
  onInspect: (target: DrawerTarget) => void;
}) {
  const [group, setGroup] = useState<"durations" | "percentages" | "amounts">("durations");

  if (!facts) return null;
  const total = facts.durations.length + facts.percentages.length + facts.amounts.length;
  if (total === 0) return null;

  const list = facts[group];

  return (
    <div className="glass-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
            <Hash className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-[var(--text)]">
              Auto-extracted numbers &amp; deadlines
            </h3>
            <p className="text-[11px] text-[var(--text-subtle)]">
              Click any chip to open its exact clause on the PDF page · zero AI cost
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface-hover)] p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setGroup("durations")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 cursor-pointer ${
              group === "durations" ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]" : "text-[var(--text-muted)]"
            }`}
          >
            <CalendarClock className="h-3 w-3" />
            Dates ({facts.durations.length})
          </button>
          <button
            type="button"
            onClick={() => setGroup("percentages")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 cursor-pointer ${
              group === "percentages" ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]" : "text-[var(--text-muted)]"
            }`}
          >
            <Percent className="h-3 w-3" />
            Caps ({facts.percentages.length})
          </button>
          <button
            type="button"
            onClick={() => setGroup("amounts")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 cursor-pointer ${
              group === "amounts" ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]" : "text-[var(--text-muted)]"
            }`}
          >
            <Coins className="h-3 w-3" />
            Amounts ({facts.amounts.length})
          </button>
        </div>
      </div>

      {list.length === 0 ? (
        <p className="mt-3 text-xs text-[var(--text-subtle)]">
          No {group} detected in this document.
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          {list.map((item, idx) => {
            const matched = findClauseForRef(clauses, item.clause);
            return (
              <button
                key={`${item.value}-${item.clause}-${idx}`}
                type="button"
                disabled={!matched}
                title={item.snippet}
                onClick={() =>
                  matched &&
                  onInspect({
                    clause: matched,
                    highlightWords: [item.value],
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/60 px-3 py-1.5 text-xs transition hover:border-[var(--primary)] hover:bg-[var(--primary-soft)] disabled:opacity-50 cursor-pointer"
              >
                <span className="font-mono font-bold text-[var(--text)]">{item.value}</span>
                <span className="font-mono text-[10px] text-[var(--primary)]">
                  [{item.clause}]
                </span>
                <span className="text-[10px] text-[var(--text-subtle)]">p.{item.page}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
