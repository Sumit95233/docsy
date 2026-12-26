"use client";

import {
  AlertCircle,
  AlertTriangle,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  Hash,
  Info,
  Loader2,
  MessageSquare,
  MinusCircle,
  Radar,
  Search,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar as RechartsRadar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { extractKeywords, findClauseForRef } from "@/lib/export";
import type {
  ClauseItem,
  DrawerTarget,
  KeyFactsResponse,
  RiskItem,
  RiskPattern,
  RiskReport,
  Severity,
  Verdict,
} from "@/lib/types";
import { KeyFactsStrip } from "./KeyFactsStrip";

const VERDICT_META: Record<
  Verdict,
  { label: string; color: string; pill: string; icon: typeof AlertCircle; order: number }
> = {
  risky: {
    label: "Risky",
    color: "#f43f5e",
    pill: "border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] text-[var(--risk-high)]",
    icon: AlertCircle,
    order: 0,
  },
  caution: {
    label: "Caution",
    color: "#f59e0b",
    pill: "border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] text-[var(--risk-med)]",
    icon: AlertTriangle,
    order: 1,
  },
  safe: {
    label: "Safe",
    color: "#10b981",
    pill: "border-[var(--risk-low-border)] bg-[var(--risk-low-bg)] text-[var(--risk-low)]",
    icon: CheckCircle2,
    order: 2,
  },
  not_present: {
    label: "Not present",
    color: "#64748b",
    pill: "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]",
    icon: MinusCircle,
    order: 3,
  },
};

const SEV_WEIGHT: Record<Severity, number> = { high: 3, medium: 2, low: 1 };

function RiskGauge({ score, level }: { score: number; level: string }) {
  const radius = 74;
  const circ = 2 * Math.PI * radius;
  const arcLen = circ * 0.75;
  const offset = arcLen - (Math.max(0, Math.min(100, score)) / 100) * arcLen;
  const color = score < 34 ? "#10b981" : score < 67 ? "#f59e0b" : "#f43f5e";

  return (
    <div className="relative mx-auto flex h-48 w-48 items-center justify-center">
      <svg viewBox="0 0 180 180" className="h-full w-full -rotate-[225deg]">
        <circle
          cx="90"
          cy="90"
          r={radius}
          fill="none"
          stroke="var(--border-strong)"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${arcLen} ${circ}`}
        />
        <circle
          cx="90"
          cy="90"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${arcLen} ${circ}`}
          className="gauge-arc"
          style={
            {
              "--gauge-circ": `${arcLen}`,
              "--gauge-offset": `${offset}`,
              filter: `drop-shadow(0 0 14px ${color}66)`,
            } as React.CSSProperties
          }
        />
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-2">
        <span className="font-display text-5xl font-extrabold tabular-nums" style={{ color }}>
          {score}
        </span>
        <span className="mt-1 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
          {level}
        </span>
      </div>
    </div>
  );
}

function RiskCard({
  item,
  clauses,
  bookmarkedIds,
  onToggleBookmark,
  onInspect,
  onAsk,
}: {
  item: RiskItem;
  clauses: ClauseItem[];
  bookmarkedIds?: Set<string>;
  onToggleBookmark?: (clause: ClauseItem) => void;
  onInspect: (target: DrawerTarget) => void;
  onAsk: (question: string) => void;
}) {
  const meta = VERDICT_META[item.verdict] || VERDICT_META.not_present;
  const Icon = meta.icon;
  const matched = findClauseForRef(clauses, item.clause);
  const hl = [...extractKeywords(item.title, 4), ...extractKeywords(item.summary, 4)];
  const cid = (item.clause || "").replace(/^\[|\]$/g, "") || "—";
  const isSaved = Boolean(matched && bookmarkedIds?.has(matched.chunk_id));

  const handleGlaze = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--cx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--cy", `${e.clientY - r.top}px`);
  };

  return (
    <div
      onMouseMove={handleGlaze}
      className="glass-card glass-card-hover card-glaze flex h-full flex-col p-5"
      style={{ borderLeftWidth: 4, borderLeftColor: meta.color }}
    >
      <div className="relative z-10 flex items-start justify-between gap-3">
        <h4 className="font-display text-[15px] font-bold leading-snug text-[var(--text)]">
          {item.title}
        </h4>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.pill}`}
        >
          <Icon className="h-3 w-3" />
          {meta.label}
        </span>
      </div>

      <div className="relative z-10 mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
        <span className="rounded-md border border-[var(--border)] bg-[var(--surface-hover)] px-2 py-0.5 font-semibold uppercase tracking-wide text-[var(--text-muted)]">
          {item.severity} severity
        </span>
        <span className="rounded-md bg-[var(--primary-soft)] px-2 py-0.5 font-mono font-semibold text-[var(--text)]">
          [{cid}]
        </span>
      </div>

      <p className="relative z-10 mt-3 flex-1 text-sm leading-relaxed text-[var(--text-muted)]">
        {item.summary || "No summary returned for this topic."}
      </p>

      <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={!matched}
            onClick={() =>
              matched && onInspect({ clause: matched, highlightWords: hl, riskItem: item })
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--emerald)] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <Eye className="h-3.5 w-3.5" />
            {matched ? `Inspect p.${matched.page_start}` : "No page link"}
          </button>
          <button
            type="button"
            onClick={() =>
              onAsk(
                `Explain ${item.title} (clause [${cid}]) in plain language, including limits and exceptions.`
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-[var(--emerald)] transition hover:bg-[var(--emerald-soft)] cursor-pointer"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Ask AI
          </button>
        </div>

        {matched && onToggleBookmark && (
          <button
            type="button"
            onClick={() => onToggleBookmark(matched)}
            aria-label={isSaved ? "Remove from Saved" : "Save to checklist"}
            title={isSaved ? "Saved in checklist" : "Save to checklist"}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border transition cursor-pointer ${
              isSaved
                ? "border-emerald-500/40 bg-[var(--emerald-soft)] text-[var(--emerald)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-subtle)] hover:border-[var(--text)] hover:text-[var(--text)]"
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`} />
          </button>
        )}
      </div>
    </div>
  );
}

export function RiskView({
  filename,
  patterns,
  risk,
  clauses,
  facts,
  loading,
  error,
  geminiConfigured,
  bookmarkedIds,
  onToggleBookmark,
  onRunScan,
  onInspect,
  onAsk,
}: {
  filename: string;
  patterns: RiskPattern[];
  risk: RiskReport | null;
  clauses: ClauseItem[];
  facts: KeyFactsResponse | null;
  loading: boolean;
  error: string | null;
  geminiConfigured: boolean;
  bookmarkedIds?: Set<string>;
  onToggleBookmark?: (clause: ClauseItem) => void;
  onRunScan: (force?: boolean) => void;
  onInspect: (target: DrawerTarget) => void;
  onAsk: (question: string) => void;
}) {
  const [verdictFilter, setVerdictFilter] = useState<"all" | Verdict>("all");
  const [sevFilter, setSevFilter] = useState<Severity[]>([]);
  const [query, setQuery] = useState("");
  const [showMethod, setShowMethod] = useState(false);
  const [exposureChart, setExposureChart] = useState<"bar" | "radar">("bar");
  const [copiedSummary, setCopiedSummary] = useState(false);

  const items = risk?.items || [];

  const radarData = useMemo(
    () =>
      items.slice(0, 10).map((i) => ({
        topic: i.title.split(/[\s/(]/)[0].slice(0, 11),
        score:
          i.verdict === "risky" ? 100 : i.verdict === "caution" ? 55 : i.verdict === "safe" ? 15 : 0,
      })),
    [items]
  );

  const counts = useMemo(() => {
    const c: Record<Verdict, number> = { risky: 0, caution: 0, safe: 0, not_present: 0 };
    for (const it of items) c[it.verdict] = (c[it.verdict] || 0) + 1;
    return c;
  }, [items]);

  const donutData = useMemo(
    () =>
      (["risky", "caution", "safe", "not_present"] as Verdict[])
        .filter((k) => counts[k] > 0)
        .map((k) => ({
          key: k,
          name: VERDICT_META[k].label,
          value: counts[k],
          color: VERDICT_META[k].color,
        })),
    [counts]
  );

  const stackData = useMemo(
    () =>
      (["high", "medium", "low"] as Severity[]).map((sev) => {
        const sub = items.filter((i) => i.severity === sev);
        return {
          severity: sev[0].toUpperCase() + sev.slice(1),
          Risky: sub.filter((i) => i.verdict === "risky").length,
          Caution: sub.filter((i) => i.verdict === "caution").length,
          Safe: sub.filter((i) => i.verdict === "safe").length,
          "Not present": sub.filter((i) => i.verdict === "not_present").length,
        };
      }),
    [items]
  );

  const topRisks = useMemo(
    () =>
      items
        .filter((i) => i.verdict === "risky")
        .sort((a, b) => (SEV_WEIGHT[b.severity] || 0) - (SEV_WEIGHT[a.severity] || 0))
        .slice(0, 3),
    [items]
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...items]
      .filter((i) => verdictFilter === "all" || i.verdict === verdictFilter)
      .filter((i) => sevFilter.length === 0 || sevFilter.includes(i.severity))
      .filter(
        (i) =>
          !needle ||
          `${i.title} ${i.summary} ${i.clause}`.toLowerCase().includes(needle)
      )
      .sort(
        (a, b) =>
          (VERDICT_META[a.verdict]?.order ?? 9) - (VERDICT_META[b.verdict]?.order ?? 9) ||
          (SEV_WEIGHT[b.severity] || 0) - (SEV_WEIGHT[a.severity] || 0)
      );
  }, [items, verdictFilter, sevFilter, query]);

  const toggleSev = (s: Severity) => {
    setSevFilter((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  };

  const copyExecutiveSummary = async () => {
    if (!risk?.ready) return;
    const lines = [
      `DocSy Risk Brief — ${filename}`,
      `Score: ${risk.score}/100 (${risk.level})`,
      "",
      ...(topRisks.length
        ? [
            "Top Red Flags:",
            ...topRisks.map((r) => `- ${r.title} [${r.clause}]: ${r.summary}`),
            "",
          ]
        : []),
      "AI-assisted review. Not legal advice.",
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const hasFilters = verdictFilter !== "all" || sevFilter.length > 0 || Boolean(query.trim());

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Section header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[var(--text)]">
            Risk check
          </h2>
          <p className="mt-0.5 text-sm text-[var(--text-muted)]">
            Spots 10 common fine-print traps and links every finding straight to its PDF page.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {risk?.ready && (
            <button
              type="button"
              onClick={copyExecutiveSummary}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)] cursor-pointer"
            >
              {copiedSummary ? (
                <Check className="h-3.5 w-3.5 text-[var(--emerald)]" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copiedSummary ? "Copied brief" : "Copy brief"}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowMethod((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)] cursor-pointer"
          >
            <Info className="h-3.5 w-3.5" />
            How it scores
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => onRunScan(Boolean(risk?.ready))}
            className="auth-cta-btn inline-flex h-9 items-center gap-2 rounded-xl px-4 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Radar className="h-4 w-4" />
            )}
            {risk?.ready ? "Re-scan risks" : "Run AI risk scan"}
          </button>
        </div>
      </div>

      {showMethod && (
        <div className="glass-card p-4 text-sm text-[var(--text-muted)]">
          <div className="font-semibold text-[var(--text)]">How the 0–100 risk score works</div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed">
            <li>Severity weights: <strong>High = 3</strong>, <strong>Medium = 2</strong>, <strong>Low = 1</strong>.</li>
            <li>Finding points: <strong>Risky = 1.0</strong>, <strong>Caution = 0.5</strong>, <strong>Safe / Not present = 0</strong>.</li>
            <li>Each topic pulls its top matching clauses directly from your PDF before scoring.</li>
          </ul>
        </div>
      )}

      {!geminiConfigured && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] px-4 py-3 text-xs leading-relaxed text-[var(--risk-med)]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>AI risk scoring isn&apos;t connected yet</strong> — you still get instant{" "}
            <strong>Auto-extracted numbers</strong>, <strong>Quick topic hits</strong> below, full{" "}
            <strong>Terms search</strong>, <strong>Compare 2 PDFs</strong>, and{" "}
            <strong>Highlighted PDF pages</strong> right now!
          </span>
        </div>
      )}

      <KeyFactsStrip facts={facts} clauses={clauses} onInspect={onInspect} />

      {/* Instant Zero-AI Topic Hit Radar (huge immediate value even without Gemini key!) */}
      {facts && facts.topics.length > 0 && (
        <div className="glass-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--emerald-soft)] text-[var(--emerald)]">
                <Hash className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold text-[var(--text)]">
                  Instant topic hits found
                </h3>
                <p className="text-[11px] text-[var(--text-subtle)]">
                  Click any topic to jump right to its highlighted clause on the PDF page
                </p>
              </div>
            </div>
          </div>
          <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {facts.topics.map((tp) => {
              const matched = findClauseForRef(clauses, tp.first_clause);
              return (
                <button
                  key={tp.id}
                  type="button"
                  disabled={!matched}
                  onClick={() =>
                    matched &&
                    onInspect({
                      clause: matched,
                      highlightWords: extractKeywords(tp.title, 4),
                    })
                  }
                  className="group flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/50 px-3.5 py-2.5 text-left transition hover:border-emerald-500/45 hover:bg-[var(--emerald-soft)] cursor-pointer disabled:opacity-50"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[var(--text)]">{tp.title}</div>
                    <div className="mt-0.5 font-mono text-[10px] text-[var(--text-subtle)]">
                      [{tp.first_clause}] · p.{tp.first_page}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-emerald-500/30 bg-[var(--bg-elevated)] px-2 py-0.5 font-mono text-[10.5px] font-bold text-[var(--emerald)]">
                    {tp.count}×
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] px-4 py-3 text-sm text-[var(--risk-high)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="grid gap-4 lg:grid-cols-3">
          {[0, 1, 2].map((n) => (
            <div key={n} className="glass-card h-64 animate-pulse p-5">
              <div className="h-4 w-1/3 rounded bg-[var(--border-strong)]" />
              <div className="mt-6 h-36 rounded-xl bg-[var(--border)]" />
            </div>
          ))}
        </div>
      )}

      {!loading && !risk?.ready && (
        <div className="glass-card p-6">
          <h3 className="font-display text-base font-bold text-[var(--text)]">
            10 traps checked by the AI risk scan
          </h3>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Tap <strong>Run AI risk scan</strong> above to grade every topic below as Risky, Caution, or Safe.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {patterns.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/45 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="text-sm font-semibold text-[var(--text)]">{p.title}</span>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      p.severity === "high"
                        ? "border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] text-[var(--risk-high)]"
                        : p.severity === "medium"
                          ? "border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] text-[var(--risk-med)]"
                          : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-muted)]"
                    }`}
                  >
                    {p.severity}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[var(--text-subtle)]">
                  Checks: <span className="italic">{p.query}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && risk?.ready && risk.score !== null && (
        <>
          <div className="grid gap-4 lg:grid-cols-[1.05fr_1fr_1.35fr]">
            <div className="glass-card p-5 text-center">
              <div className="text-left">
                <h3 className="font-display text-sm font-bold text-[var(--text)]">
                  Overall risk score
                </h3>
                <p className="text-[11px] text-[var(--text-subtle)]">
                  0 = safer · 100 = higher risk
                </p>
              </div>
              <div className="mt-2">
                <RiskGauge score={risk.score} level={risk.level || "Score"} />
              </div>
            </div>

            <div className="glass-card p-5">
              <h3 className="font-display text-sm font-bold text-[var(--text)]">
                Findings breakdown
              </h3>
              <p className="text-[11px] text-[var(--text-subtle)]">
                Click any slice to filter below
              </p>
              <div className="mt-2 h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={74}
                      paddingAngle={4}
                      onClick={(entry) => {
                        const vKey = (entry as unknown as { key?: Verdict; payload?: { key?: Verdict } })?.key ??
                          (entry as unknown as { payload?: { key?: Verdict } })?.payload?.key;
                        if (vKey) {
                          setVerdictFilter((cur) => (cur === vKey ? "all" : vKey));
                        }
                      }}
                      className="cursor-pointer"
                    >
                      {donutData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} stroke="transparent" />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "var(--surface-solid)",
                        border: "1px solid var(--border-strong)",
                        borderRadius: 10,
                        color: "var(--text)",
                        fontSize: 12,
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-bold text-[var(--text)]">
                    {exposureChart === "bar" ? "Exposure by severity" : "Risk profile radar"}
                  </h3>
                  <p className="text-[11px] text-[var(--text-subtle)]">
                    {exposureChart === "bar"
                      ? "Findings grouped by impact"
                      : "Risk shape across 10 traps"}
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-hover)] p-0.5 text-[10px] font-semibold">
                  <button
                    type="button"
                    onClick={() => setExposureChart("bar")}
                    className={`rounded-md px-2 py-1 cursor-pointer ${
                      exposureChart === "bar" ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]" : "text-[var(--text-muted)]"
                    }`}
                  >
                    Bar
                  </button>
                  <button
                    type="button"
                    onClick={() => setExposureChart("radar")}
                    className={`rounded-md px-2 py-1 cursor-pointer ${
                      exposureChart === "radar" ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]" : "text-[var(--text-muted)]"
                    }`}
                  >
                    Radar
                  </button>
                </div>
              </div>
              <div className="mt-2 h-48">
                <ResponsiveContainer width="100%" height="100%">
                  {exposureChart === "bar" ? (
                    <BarChart data={stackData} layout="vertical" margin={{ left: 6, right: 12 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="severity"
                        tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                        width={60}
                      />
                      <Tooltip
                        contentStyle={{
                          background: "var(--surface-solid)",
                          border: "1px solid var(--border-strong)",
                          borderRadius: 10,
                          color: "var(--text)",
                          fontSize: 12,
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="Risky" stackId="a" fill="#f43f5e" barSize={20} />
                      <Bar dataKey="Caution" stackId="a" fill="#f59e0b" barSize={20} />
                      <Bar dataKey="Safe" stackId="a" fill="#10b981" barSize={20} />
                      <Bar dataKey="Not present" stackId="a" fill="#64748b" radius={[0, 4, 4, 0]} barSize={20} />
                    </BarChart>
                  ) : (
                    <RadarChart data={radarData} cx="50%" cy="52%" outerRadius="68%">
                      <PolarGrid stroke="var(--border-strong)" />
                      <PolarAngleAxis dataKey="topic" tick={{ fill: "var(--text-muted)", fontSize: 9 }} />
                      <Tooltip
                        contentStyle={{
                          background: "var(--surface-solid)",
                          border: "1px solid var(--border-strong)",
                          borderRadius: 10,
                          color: "var(--text)",
                          fontSize: 12,
                        }}
                      />
                      <RechartsRadar
                        name="Risk"
                        dataKey="score"
                        stroke="#f43f5e"
                        fill="#f43f5e"
                        fillOpacity={0.28}
                      />
                    </RadarChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {topRisks.length > 0 && (
            <div>
              <h3 className="font-display mb-3 flex items-center gap-2 text-base font-bold text-[var(--risk-high)]">
                <AlertCircle className="h-4 w-4" />
                Check these first
              </h3>
              <div className="grid gap-4 md:grid-cols-3">
                {topRisks.map((it) => (
                  <RiskCard
                    key={`top-${it.id}`}
                    item={it}
                    clauses={clauses}
                    bookmarkedIds={bookmarkedIds}
                    onToggleBookmark={onToggleBookmark}
                    onInspect={onInspect}
                    onAsk={onAsk}
                  />
                ))}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[var(--text)]">
                All findings ({filtered.length})
              </h3>
              {hasFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setVerdictFilter("all");
                    setSevFilter([]);
                    setQuery("");
                  }}
                  className="text-xs font-semibold text-[var(--emerald)] hover:underline cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex flex-wrap rounded-xl border border-[var(--border)] bg-[var(--surface)] p-0.5">
                {(["all", "risky", "caution", "safe", "not_present"] as const).map((v) => {
                  const lbl =
                    v === "all"
                      ? `All (${items.length})`
                      : `${VERDICT_META[v].label} (${counts[v]})`;
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setVerdictFilter(v)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        verdictFilter === v
                          ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]"
                          : "text-[var(--text-muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                {(["high", "medium", "low"] as Severity[]).map((s) => {
                  const active = sevFilter.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggleSev(s)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize transition cursor-pointer ${
                        active
                          ? "border-emerald-500/45 bg-[var(--emerald-soft)] text-[var(--emerald)]"
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>

              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-subtle)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter by word or section…"
                  aria-label="Filter risk findings"
                  className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--emerald)] focus:outline-none"
                />
              </div>
            </div>

            {filtered.length === 0 ? (
              <div className="glass-card p-8 text-center text-sm text-[var(--text-muted)]">
                No findings match those filters.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {filtered.map((it) => (
                  <RiskCard
                    key={it.id}
                    item={it}
                    clauses={clauses}
                    bookmarkedIds={bookmarkedIds}
                    onToggleBookmark={onToggleBookmark}
                    onInspect={onInspect}
                    onAsk={onAsk}
                  />
                ))}
              </div>
            )}
          </div>
          <p className="text-[11px] text-[var(--text-subtle)]">
            AI-generated summary cached for this document. Double-check key lines in the PDF viewer — not legal advice.
          </p>
        </>
      )}
    </div>
  );
}
