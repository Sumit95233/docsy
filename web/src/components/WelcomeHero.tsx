"use client";

import {
  AlertTriangle,
  ArrowRight,
  Ban,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  FileSearch,
  FileUp,
  Globe,
  HelpCircle,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
  Zap,
} from "lucide-react";
import Link from "next/link";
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

const BENTO_FEATURES = [
  {
    icon: Zap,
    title: "Hybrid RRF Retrieval",
    desc: "Fuses BM25 exact legal term matching with bge-small dense semantics via Reciprocal Rank Fusion.",
    tag: "0.93 MRR",
  },
  {
    icon: AlertTriangle,
    title: "10-Pattern Risk Radar",
    desc: "Scores waiting periods, room rent caps, sub-limits, co-pay, exclusions, penalties, and non-disclosure.",
    tag: "0–100 score",
  },
  {
    icon: Ban,
    title: "Zero-Guess Abstention",
    desc: "Generic PDF tools hallucinate confidently. DocSy says \"no evidence\" when the document doesn't cover it.",
    tag: "8 / 8 clean",
  },
  {
    icon: BookOpen,
    title: "Highlighted PDF Proof",
    desc: "Click any citation chip to slide open the actual PyMuPDF-rendered page with matched terms highlighted.",
    tag: "Page-level",
  },
  {
    icon: Globe,
    title: "English · Hindi · Hinglish",
    desc: "Read complex legal clauses in the language you actually think in — clause IDs stay preserved.",
    tag: "3 languages",
  },
  {
    icon: Download,
    title: "Multi-Format Exports",
    desc: "Download complete Risk Reports (.md / .json), Q&A transcripts (.md), and Clause Index spreadsheets (.csv).",
    tag: "1-click",
  },
];

const COMPARISONS = [
  { feature: "Hierarchical clause IDs (e.g. 9.A.2)", generic: false, docsy: true },
  { feature: "BM25 + dense Hybrid RRF retrieval", generic: false, docsy: true },
  { feature: "Drops invented / ungrounded citations", generic: false, docsy: true },
  { feature: "Refuses to guess when evidence is missing", generic: false, docsy: true },
  { feature: "Actual PDF page preview with highlights", generic: false, docsy: true },
  { feature: "Free zero-API Search Lab comparison", generic: false, docsy: true },
];

const FAQS = [
  {
    q: "Is it safe to upload personal or confidential contracts?",
    a: "DocSy currently runs on the free Gemini tier for LLM answers and risk scans, so please upload public or redacted documents only. The Clauses Explorer, Hybrid Search Lab, and PDF page viewer run without sending text to Gemini.",
  },
  {
    q: "What kinds of PDFs work best?",
    a: "Any digital (text-based) PDF such as health/life insurance policies, rental leases, loan agreements, offer letters, or terms of service. Scanned image-only PDFs require OCR, which is on the roadmap.",
  },
  {
    q: "Why do I need an account?",
    a: "You don't! Click \"Try sample health policy\" or \"Continue as Guest\" to explore immediately. Creating a free account saves your analyzed document library, risk score snapshots, and Q&A history in SQLite.",
  },
  {
    q: "Can DocSy replace a lawyer?",
    a: "No. DocSy is an AI-powered reading and evidence-finding assistant to help you spot key terms and ask better questions before you sign — it is not legal advice.",
  },
  {
    q: "Why is Hybrid RRF better than regular vector search?",
    a: "Legal documents mix paraphrases ('knee replacement') with exact contract wording ('Joint Replacement', 'Code–Excl03'). Fusing dense embeddings and BM25 catches both and pushed our benchmark MRR from 0.86 to 0.93.",
  },
];

export function WelcomeHero({
  sampleAvailable,
  loading,
  error,
  isSignedIn,
  onUploadFile,
  onLoadSample,
}: {
  sampleAvailable: boolean;
  loading: boolean;
  error: string | null;
  isSignedIn: boolean;
  onUploadFile: (file: File) => void;
  onLoadSample: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleFiles = (files: FileList | null) => {
    if (!files || !files[0]) return;
    if (!files[0].name.toLowerCase().endsWith(".pdf")) return;
    onUploadFile(files[0]);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 pb-16 pt-6 sm:px-6 lg:px-8 animate-fade-up">
      {/* Hero section */}
      <section className="glass-card glow-border relative overflow-hidden p-6 sm:p-10 lg:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-amber-400/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-teal-400/12 blur-3xl"
        />

        <div className="relative grid items-center gap-10 lg:grid-cols-[1.22fr_0.9fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--primary-soft)] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--primary)]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Citation-grounded Hybrid RAG
            </div>

            <h1 className="font-display hero-gradient-text mt-5 text-4xl font-extrabold leading-[1.03] sm:text-5xl lg:text-6xl">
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
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#e0b464] to-[#c8963e] px-5 py-2.5 text-sm font-semibold text-[#09090b] shadow-lg shadow-amber-500/20 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  Try sample health policy
                </button>
              )}
              {!isSignedIn && (
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] transition hover:border-[var(--primary)] hover:bg-[var(--primary-soft)]"
                >
                  Create free account
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] px-4 py-2.5 text-sm text-[var(--risk-high)]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Clean zero-overlap document preview card */}
          <div className="hidden lg:block" aria-hidden="true">
            <div className="space-y-3">
              <div className="glass-card p-5">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                  <span className="rounded-lg bg-[#e0b464] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#09090b]">
                    § 9.A.2
                  </span>
                  <span className="text-[11px] font-medium text-[var(--text-subtle)]">
                    Page 5 · Health Insurance Sample
                  </span>
                </div>
                <div className="mt-4 space-y-2.5">
                  <div className="h-2 w-4/5 rounded-full bg-[var(--border-strong)]" />
                  <div className="h-2 w-3/5 rounded-full bg-[var(--border)]" />
                  <div className="rounded-xl border border-[var(--risk-med-border)] border-l-[3px] border-l-[var(--amber)] bg-[var(--risk-med-bg)] px-3.5 py-2.5">
                    <div className="text-[12px] font-semibold text-[var(--risk-med)]">
                      Joint replacement — 24-month waiting period
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--risk-high-border)] border-l-[3px] border-l-[var(--risk-high)] bg-[var(--risk-high-bg)] px-3.5 py-2.5">
                    <span className="text-[12px] font-semibold text-[var(--risk-high)]">
                      Room rent capped at 1% of sum insured
                    </span>
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--risk-high)]" />
                  </div>
                  <div className="h-2 w-11/12 rounded-full bg-[var(--border)]" />
                  <div className="h-2 w-2/3 rounded-full bg-[var(--border)]" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="glass-card flex items-center gap-2 px-3 py-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--risk-low-bg)] text-[var(--risk-low)]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-semibold text-[var(--text)]">Page Proof</div>
                    <div className="truncate text-[9.5px] text-[var(--risk-low)]">Exact source</div>
                  </div>
                </div>

                <div className="glass-card flex items-center gap-2 px-3 py-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--risk-high-bg)] text-[var(--risk-high)]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-semibold text-[var(--text)]">Red Flags</div>
                    <div className="truncate text-[9.5px] text-[var(--risk-high)]">Auto-spotted</div>
                  </div>
                </div>

                <div className="glass-card flex items-center gap-2 px-3 py-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--primary-soft)] text-[var(--primary)]">
                    <HelpCircle className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-semibold text-[var(--text)]">No Guessing</div>
                    <div className="truncate text-[9.5px] text-[var(--primary)]">Says if missing</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Supported document types strip */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs text-[var(--text-muted)]">
        <span className="font-semibold uppercase tracking-[0.12em] text-[var(--text-subtle)]">
          Built for:
        </span>
        {[
          "Health & Life Insurance",
          "Rental & Lease Agreements",
          "Personal & Home Loans",
          "Offer Letters & NDAs",
          "SaaS Terms & Policies",
        ].map((chip) => (
          <span
            key={chip}
            className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 font-medium"
          >
            {chip}
          </span>
        ))}
      </div>

      {/* 3-step flow */}
      <section className="grid gap-4 md:grid-cols-3">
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
            desc: "Scores 10 consumer fine-print traps (0–100) with interactive charts, radar profile, and PDF proof.",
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

      {/* Bento Feature Grid */}
      <section id="features" className="space-y-4">
        <div className="text-center">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--primary)]">
            Engineered for trust
          </span>
          <h2 className="font-display mt-1.5 text-2xl font-extrabold text-[var(--text)] sm:text-3xl">
            Everything generic PDF bots get wrong — fixed.
          </h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BENTO_FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="glass-card glass-card-hover flex flex-col p-5">
                <div className="flex items-center justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <span className="rounded-full border border-[var(--border)] bg-[var(--surface-hover)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-muted)]">
                    {f.tag}
                  </span>
                </div>
                <h3 className="font-display mt-4 text-base font-bold text-[var(--text)]">
                  {f.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
                  {f.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Comparison + Benchmark */}
      <section id="benchmark" className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="glass-card p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-[var(--text)]">
                Why Hybrid RRF beats single-mode search
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Retrieval ablation on 38 labelled policy questions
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
          <div className="mt-4 grid grid-cols-4 gap-2">
            {[
              { l: "Refusals", v: "8/8" },
              { l: "False refus.", v: "0/38" },
              { l: "Valid cites", v: "37/38" },
              { l: "MRR", v: "0.93" },
            ].map((x) => (
              <div key={x.l} className="rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/45 p-2.5 text-center">
                <div className="font-display text-base font-extrabold text-[var(--text)]">{x.v}</div>
                <div className="text-[10px] text-[var(--text-subtle)]">{x.l}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-6">
          <h2 className="font-display text-base font-bold text-[var(--text)]">
            Generic PDF Chat vs DocSy
          </h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Built for high-stakes fine print, not vague summaries
          </p>
          <div className="mt-4 overflow-hidden rounded-xl border border-[var(--border)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--surface-hover)] text-[10px] uppercase tracking-wider text-[var(--text-subtle)]">
                <tr>
                  <th className="px-3.5 py-2.5">Capability</th>
                  <th className="px-3 py-2.5 text-center">Generic</th>
                  <th className="px-3 py-2.5 text-center text-[var(--primary)]">DocSy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {COMPARISONS.map((row) => (
                  <tr key={row.feature}>
                    <td className="px-3.5 py-2.5 text-[var(--text-muted)]">{row.feature}</td>
                    <td className="px-3 py-2.5 text-center">
                      <X className="mx-auto h-4 w-4 text-[var(--risk-high)]/70" />
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <Check className="mx-auto h-4 w-4 text-[var(--risk-low)]" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section id="faq" className="mx-auto max-w-3xl space-y-3">
        <h2 className="font-display text-center text-2xl font-extrabold text-[var(--text)]">
          Frequently asked questions
        </h2>
        <div className="space-y-2.5 pt-2">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="glass-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)]/40 cursor-pointer"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--text-subtle)] transition-transform ${
                      isOpen ? "rotate-180 text-[var(--primary)]" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-[var(--border)] px-5 py-3.5 text-sm leading-relaxed text-[var(--text-muted)]">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="glass-card glow-border relative overflow-hidden p-8 text-center">
        <div className="mx-auto max-w-xl">
          <h2 className="font-display text-2xl font-extrabold text-[var(--text)] sm:text-3xl">
            Ready to catch what&apos;s hiding in the fine print?
          </h2>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Jump straight in with the sample health policy, or create a free account to keep your document history.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {sampleAvailable && (
              <button
                type="button"
                disabled={loading}
                onClick={onLoadSample}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#e0b464] to-[#c8963e] px-5 py-2.5 text-sm font-semibold text-[#09090b] shadow-lg shadow-amber-500/20 hover:brightness-110 cursor-pointer"
              >
                <Sparkles className="h-4 w-4" />
                Launch demo now
              </button>
            )}
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-5 py-2.5 text-sm font-semibold text-[var(--text)] hover:bg-[var(--surface-hover)]"
            >
              <Lock className="h-4 w-4 text-[var(--primary)]" />
              {isSignedIn ? "Manage account" : "Sign in to DocSy"}
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--text-subtle)]">
        <div className="flex items-center gap-3">
          <span className="font-display font-bold text-[var(--text)]">DocSy</span>
          <span>·</span>
          <span>AI-generated review, not legal advice</span>
        </div>
        <div className="flex items-center gap-4">
          <a
            href="https://github.com/Sumit95233/docsy"
            target="_blank"
            rel="noreferrer"
            className="hover:text-[var(--text)] transition"
          >
            GitHub
          </a>
          <Link href="/login" className="hover:text-[var(--text)] transition">
            Sign in
          </Link>
          <Link href="/register" className="hover:text-[var(--text)] transition">
            Sign up
          </Link>
        </div>
      </footer>
    </div>
  );
}
