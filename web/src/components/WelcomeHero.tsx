"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileSearch,
  FileUp,
  HelpCircle,
  Loader2,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const ABLATION_DATA = [
  { method: "Vector only", "hit@5": 0.92, "recall@5": 0.92, MRR: 0.86 },
  { method: "BM25 only", "hit@5": 0.97, "recall@5": 0.97, MRR: 0.9 },
  { method: "Hybrid (RRF)", "hit@5": 1.0, "recall@5": 0.99, MRR: 0.93 },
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
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8 animate-fade-up">
      {/* Hero section */}
      <section className="glass-card relative overflow-hidden p-6 sm:p-10 lg:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl"
        />

        <div className="relative grid items-center gap-10 lg:grid-cols-[1.22fr_0.9fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--primary-soft)] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--primary)]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Citation-grounded Hybrid RAG
            </div>

            <h1 className="font-display hero-gradient-text mt-5 text-4xl font-extrabold leading-[1.04] sm:text-5xl lg:text-6xl">
              Know before you sign.
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
              Upload any insurance policy, rental lease, or loan agreement.{" "}
              <strong className="font-semibold text-[var(--text)]">DocSy</strong>{" "}
              flags risky fine print, answers in plain language, and proves every
              claim on the{" "}
              <span className="font-medium text-[var(--text)]">
                exact highlighted PDF page
              </span>{" "}
              — or honestly abstains when evidence isn&apos;t there.
            </p>

            {/* Dropzone */}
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
              className={`mt-7 flex cursor-pointer flex-col items-center justify-between gap-4 rounded-2xl border border-dashed p-5 transition sm:flex-row ${
                dragging
                  ? "border-[var(--primary)] bg-[var(--primary-soft)] scale-[1.01]"
                  : "border-[var(--border-strong)] bg-[var(--surface-hover)]/60 hover:border-[var(--primary)]"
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
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Upload className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <div className="text-sm font-semibold text-[var(--text)]">
                    {loading
                      ? "Reading PDF & indexing clauses…"
                      : "Drop your PDF here, or click to browse"}
                  </div>
                  <div className="text-xs text-[var(--text-subtle)]">
                    Public digital PDFs only · Max 25 MB · Free Gemini tier
                  </div>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold text-[var(--text)]">
                Choose PDF
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              {sampleAvailable && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={onLoadSample}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  Try sample health policy
                </button>
              )}
              <div className="flex flex-wrap gap-2 text-xs text-[var(--text-muted)]">
                {["Health policies", "Rental leases", "Loan terms", "EN · HI · Hinglish"].map(
                  (chip) => (
                    <span
                      key={chip}
                      className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1"
                    >
                      {chip}
                    </span>
                  )
                )}
              </div>
            </div>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] px-4 py-2.5 text-sm text-[var(--risk-high)]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Floating interactive-style preview illustration */}
          <div className="relative hidden min-h-[300px] lg:block" aria-hidden="true">
            <div className="glass-card animate-float absolute inset-x-10 top-2 p-5">
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-indigo-500 px-2.5 py-1 font-mono text-[11px] font-semibold text-white">
                  § 9.A.2
                </span>
                <span className="text-[11px] font-medium text-[var(--text-subtle)]">
                  Page 9 · Specific waiting period
                </span>
              </div>
              <div className="mt-4 space-y-2.5">
                <div className="h-2 w-4/5 rounded-full bg-[var(--border-strong)]" />
                <div className="h-2 w-3/5 rounded-full bg-[var(--border)]" />
                <div className="rounded-xl border border-amber-400/40 bg-amber-400/12 px-3 py-2.5">
                  <div className="font-mono text-[11px] font-semibold text-amber-300">
                    Joint replacement — 24 months waiting period
                  </div>
                </div>
                <div className="rounded-xl border border-rose-400/40 bg-rose-500/12 px-3 py-2.5 flex items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold text-rose-300">
                    Room rent capped at 1% of sum insured
                  </span>
                  <span className="h-2 w-2 rounded-full bg-rose-400" />
                </div>
                <div className="h-2 w-11/12 rounded-full bg-[var(--border)]" />
                <div className="h-2 w-2/3 rounded-full bg-[var(--border)]" />
              </div>
            </div>

            <div className="glass-card animate-float-alt absolute -left-2 bottom-20 flex items-center gap-2.5 px-3.5 py-2.5 border-emerald-400/35">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[var(--text)]">Verified cite</div>
                <div className="font-mono text-[10px] text-emerald-400">Hybrid RRF #1</div>
              </div>
            </div>

            <div className="glass-card animate-float-alt absolute right-0 top-0 flex items-center gap-2.5 px-3.5 py-2.5 border-rose-400/35">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/15 text-rose-400">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[var(--text)]">Red flag found</div>
                <div className="font-mono text-[10px] text-rose-400">High severity</div>
              </div>
            </div>

            <div className="glass-card animate-float absolute bottom-2 right-4 flex items-center gap-2.5 px-3.5 py-2.5 border-indigo-400/35">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
                <HelpCircle className="h-4 w-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[var(--text)]">Zero hallucination</div>
                <div className="font-mono text-[10px] text-indigo-400">8 / 8 abstained</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-step cards */}
      <section className="mt-6 grid gap-4 md:grid-cols-3">
        {[
          {
            icon: FileUp,
            step: "01",
            title: "Upload & clause-split",
            desc: "Strips repeated headers/footers and builds hierarchical IDs like 9.A.2 and 8.B.4 so citations never collide.",
          },
          {
            icon: AlertTriangle,
            step: "02",
            title: "Executive risk scan",
            desc: "Scores 10 consumer fine-print traps (0–100) with interactive charts, priority flags, and PDF page proof.",
          },
          {
            icon: FileSearch,
            step: "03",
            title: "Ask with proof",
            desc: "BM25 + dense bge-small fused with RRF, strict citation verification, and honest refusal when missing.",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.step} className="glass-card glass-card-hover p-5">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="font-mono text-xs font-semibold text-[var(--text-subtle)]">
                  {item.step}
                </span>
              </div>
              <h2 className="font-display mt-4 text-base font-bold text-[var(--text)]">
                {item.title}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
                {item.desc}
              </p>
            </div>
          );
        })}
      </section>

      {/* Benchmark section */}
      <section className="mt-6 grid gap-4 lg:grid-cols-[1.25fr_1fr]">
        <div className="glass-card p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text)]">
                Why Hybrid RRF beats single-mode search
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Retrieval ablation on 38 labelled insurance policy questions
              </p>
            </div>
            <span className="rounded-full border border-[var(--risk-low-border)] bg-[var(--risk-low-bg)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--risk-low)]">
              MRR +0.07
            </span>
          </div>
          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ABLATION_DATA} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="method"
                  tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                  axisLine={{ stroke: "var(--border)" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0.8, 1.02]}
                  tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--surface-solid)",
                    border: "1px solid var(--border-strong)",
                    borderRadius: 12,
                    color: "var(--text)",
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12, color: "var(--text-muted)" }} />
                <Bar dataKey="hit@5" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={28} />
                <Bar dataKey="recall@5" fill="#2dd4bf" radius={[6, 6, 0, 0]} maxBarSize={28} />
                <Bar dataKey="MRR" fill="#f472b6" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card flex flex-col justify-between p-6">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text)]">
              Answer reliability benchmark
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              46 questions: 38 answerable, 8 unanswerable
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {[
                { label: "Correct refusals", value: "8 / 8", sub: "0 guesses", tone: "text-[var(--risk-low)]" },
                { label: "False refusals", value: "0 / 38", sub: "100% recall", tone: "text-[var(--risk-low)]" },
                { label: "Valid citations", value: "37 / 38", sub: "Verified IDs", tone: "text-[var(--primary)]" },
                { label: "Hybrid MRR", value: "0.93", sub: "vs 0.86 vec", tone: "text-pink-400" },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/50 p-3.5"
                >
                  <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-subtle)]">
                    {m.label}
                  </div>
                  <div className={`font-display mt-1 text-2xl font-extrabold ${m.tone}`}>
                    {m.value}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{m.sub}</div>
                </div>
              ))}
            </div>
          </div>
          <p className="mt-4 text-[11px] leading-relaxed text-[var(--text-subtle)]">
            Honest caveat: self-authored evaluation on 1 health insurance PDF to compare retrieval methods relatively.
          </p>
        </div>
      </section>
    </div>
  );
}
