"use client";

import {
  ArrowLeft,
  BookOpen,
  Download,
  FileText,
  Flag,
  Lock,
  Menu,
  MessageSquare,
  Scale,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  askQuestion,
  fetchClauses,
  fetchHealth,
  fetchRisk,
  fetchRiskPatterns,
  loadSamplePdf,
  runRiskAnalysis,
  uploadPdf,
} from "@/lib/api";
import {
  buildFollowups,
  exportChatMarkdown,
  exportClausesCsv,
  exportRiskJson,
  exportRiskMarkdown,
  triggerDownload,
} from "@/lib/export";
import type {
  ChatMessage,
  ClauseItem,
  DocumentSummary,
  DrawerTarget,
  HealthInfo,
  Language,
  PageDensity,
  RiskPattern,
  RiskReport,
  ViewId,
} from "@/lib/types";
import { AskView } from "./AskView";
import { BrandLogo } from "./BrandLogo";
import { ClauseDrawer } from "./ClauseDrawer";
import { ClausesView } from "./ClausesView";
import { PdfViewerView } from "./PdfViewerView";
import { RiskView } from "./RiskView";
import { ThemeToggle } from "./ThemeToggle";
import { WelcomeHero } from "./WelcomeHero";

const VIEWS: { id: ViewId; label: string; icon: typeof Flag }[] = [
  { id: "risk", label: "Risk report", icon: Flag },
  { id: "ask", label: "Ask DocSy", icon: MessageSquare },
  { id: "clauses", label: "Clauses", icon: FileText },
  { id: "pdf", label: "PDF viewer", icon: BookOpen },
];

export function DocsyApp() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [patterns, setPatterns] = useState<RiskPattern[]>([]);
  const [doc, setDoc] = useState<DocumentSummary | null>(null);
  const [clauses, setClauses] = useState<ClauseItem[]>([]);
  const [pageDensity, setPageDensity] = useState<PageDensity[]>([]);
  const [riskByDoc, setRiskByDoc] = useState<Record<string, RiskReport>>({});
  const [chatsByDoc, setChatsByDoc] = useState<Record<string, ChatMessage[]>>({});

  const [view, setView] = useState<ViewId>("risk");
  const [language, setLanguage] = useState<Language>("English");
  const [topK, setTopK] = useState(4);
  const [skipPages, setSkipPages] = useState("");
  const [lastFile, setLastFile] = useState<File | null>(null);

  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [riskLoading, setRiskLoading] = useState(false);
  const [riskError, setRiskError] = useState<string | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [drawer, setDrawer] = useState<DrawerTarget | null>(null);

  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch(() =>
        setHealth({
          status: "offline",
          version: "2.0.0",
          model_loaded: false,
          gemini_configured: false,
          sample_available: true,
          indexed_docs: 0,
        })
      );
    fetchRiskPatterns().then(setPatterns).catch(() => {});
  }, []);

  const hydrateDoc = useCallback(async (summary: DocumentSummary) => {
    setDoc(summary);
    setDocError(null);
    setRiskError(null);
    const [clRes, rkRes] = await Promise.all([
      fetchClauses(summary.doc_id),
      fetchRisk(summary.doc_id).catch(() => null),
    ]);
    setClauses(clRes.clauses);
    setPageDensity(clRes.page_density);
    if (rkRes?.ready) {
      setRiskByDoc((prev) => ({ ...prev, [summary.doc_id]: rkRes }));
    }
    setSidebarOpen(false);
  }, []);

  const handleUpload = useCallback(
    async (file: File, skipSpec = "") => {
      setDocLoading(true);
      setDocError(null);
      setLastFile(file);
      try {
        const summary = await uploadPdf(file, skipSpec);
        await hydrateDoc(summary);
      } catch (e) {
        setDocError(e instanceof Error ? e.message : "Could not upload PDF");
      } finally {
        setDocLoading(false);
      }
    },
    [hydrateDoc]
  );

  const handleSample = useCallback(
    async (skipSpec = "") => {
      setDocLoading(true);
      setDocError(null);
      setLastFile(null);
      try {
        const summary = await loadSamplePdf(skipSpec);
        await hydrateDoc(summary);
      } catch (e) {
        setDocError(e instanceof Error ? e.message : "Could not load sample PDF");
      } finally {
        setDocLoading(false);
      }
    },
    [hydrateDoc]
  );

  const handleRunRisk = useCallback(
    async (force = false) => {
      if (!doc || riskLoading) return;
      setRiskLoading(true);
      setRiskError(null);
      try {
        const res = await runRiskAnalysis(doc.doc_id, force);
        setRiskByDoc((prev) => ({ ...prev, [doc.doc_id]: res }));
      } catch (e) {
        setRiskError(e instanceof Error ? e.message : "Risk scan failed");
      } finally {
        setRiskLoading(false);
      }
    },
    [doc, riskLoading]
  );

  const handleSendQuestion = useCallback(
    async (question: string) => {
      if (!doc || chatLoading) return;
      const docId = doc.doc_id;
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        role: "user",
        content: question,
        timestamp: new Date().toISOString(),
      };
      setChatsByDoc((prev) => ({
        ...prev,
        [docId]: [...(prev[docId] || []), userMsg],
      }));
      setChatLoading(true);
      try {
        const ans = await askQuestion(docId, question, topK, language);
        const asstMsg: ChatMessage = {
          id: `a-${Date.now()}`,
          role: "assistant",
          question,
          answer: ans,
          followups: ans.abstained ? [] : buildFollowups(question, doc.doc_type, ans.citations),
          timestamp: new Date().toISOString(),
        };
        setChatsByDoc((prev) => ({
          ...prev,
          [docId]: [...(prev[docId] || []), asstMsg],
        }));
      } catch (e) {
        const errMsg: ChatMessage = {
          id: `e-${Date.now()}`,
          role: "assistant",
          question,
          error: e instanceof Error ? e.message : "Failed to reach LLM",
          timestamp: new Date().toISOString(),
        };
        setChatsByDoc((prev) => ({
          ...prev,
          [docId]: [...(prev[docId] || []), errMsg],
        }));
      } finally {
        setChatLoading(false);
      }
    },
    [doc, chatLoading, topK, language]
  );

  const handleAskFromAnywhere = useCallback(
    (q: string) => {
      setView("ask");
      handleSendQuestion(q);
    },
    [handleSendQuestion]
  );

  const handleFeedback = useCallback(
    (msgId: string, fb: "up" | "down") => {
      if (!doc) return;
      setChatsByDoc((prev) => ({
        ...prev,
        [doc.doc_id]: (prev[doc.doc_id] || []).map((m) =>
          m.id === msgId ? { ...m, feedback: m.feedback === fb ? null : fb } : m
        ),
      }));
    },
    [doc]
  );

  const activeRisk = doc ? riskByDoc[doc.doc_id] || null : null;
  const activeChat = doc ? chatsByDoc[doc.doc_id] || [] : [];
  const nQuestions = activeChat.filter((m) => m.role === "user").length;
  const nCited = activeChat.filter(
    (m) => m.role === "assistant" && m.answer && m.answer.citations.length > 0
  ).length;
  const geminiConfigured = health ? health.gemini_configured : true;

  const sidebarContent = (
    <div className="flex h-full flex-col gap-5 p-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            setDoc(null);
            setSidebarOpen(false);
          }}
          className="cursor-pointer text-left"
        >
          <BrandLogo />
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-muted)] lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Document controls */}
      <div className="space-y-2.5">
        <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
          Document
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleUpload(f, "");
          }}
        />
        <button
          type="button"
          disabled={docLoading}
          onClick={() => fileRef.current?.click()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2.5 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--primary)] hover:bg-[var(--primary-soft)] cursor-pointer"
        >
          <Upload className="h-3.5 w-3.5 text-[var(--primary)]" />
          Upload PDF
        </button>

        {health?.sample_available !== false && (
          <button
            type="button"
            disabled={docLoading}
            onClick={() => handleSample("")}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-3 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:brightness-110 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Sample health policy
          </button>
        )}

        {doc && (
          <button
            type="button"
            onClick={() => {
              setDoc(null);
              setSkipPages("");
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to home
          </button>
        )}
      </div>

      {/* Preferences */}
      <div className="space-y-3 border-t border-[var(--border)] pt-4">
        <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
          Answer language
        </div>
        <div className="grid grid-cols-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-0.5">
          {(["English", "Hindi", "Hinglish"] as Language[]).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLanguage(lang)}
              className={`rounded-lg py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                language === lang
                  ? "bg-[var(--primary)] text-white"
                  : "text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              {lang}
            </button>
          ))}
        </div>

        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-muted)]">Clauses per answer (k)</span>
            <span className="font-mono font-semibold text-[var(--primary)]">{topK}</span>
          </div>
          <input
            type="range"
            min={2}
            max={8}
            value={topK}
            onChange={(e) => setTopK(Number(e.target.value))}
            aria-label="Clauses per answer"
            className="w-full accent-indigo-500 cursor-pointer"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="skip-pages-input"
            className="text-xs text-[var(--text-muted)] block"
          >
            Skip pages (optional)
          </label>
          <div className="flex gap-1.5">
            <input
              id="skip-pages-input"
              type="text"
              value={skipPages}
              onChange={(e) => setSkipPages(e.target.value)}
              placeholder="e.g. 15-19"
              className="h-8 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 font-mono text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--primary)] focus:outline-none"
            />
            {doc && (
              <button
                type="button"
                disabled={docLoading}
                onClick={() =>
                  lastFile ? handleUpload(lastFile, skipPages) : handleSample(skipPages)
                }
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-hover)] px-2.5 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--primary)] cursor-pointer"
              >
                Apply
              </button>
            )}
          </div>
          {doc?.is_sample && (
            <button
              type="button"
              onClick={() => {
                setSkipPages("15-19");
                handleSample("15-19");
              }}
              className="text-[11px] font-medium text-[var(--primary)] hover:underline cursor-pointer"
            >
              Skip sample rate tables (15–19)
            </button>
          )}
        </div>
      </div>

      {/* Status + Privacy footer */}
      <div className="mt-auto space-y-2.5 border-t border-[var(--border)] pt-4 text-[11px] text-[var(--text-subtle)]">
        <div className="flex items-center gap-2">
          <span
            className={`h-2 w-2 rounded-full ${
              health?.status === "ok" ? "bg-emerald-400" : "bg-amber-400"
            }`}
          />
          <span>
            API {health?.status === "ok" ? "online" : health ? "offline" : "connecting…"}
          </span>
        </div>
        <div className="flex items-start gap-2 leading-relaxed">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>Free Gemini tier: upload public documents only.</span>
        </div>
        <div className="flex items-start gap-2 leading-relaxed">
          <Scale className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>AI-generated review. Not legal advice.</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="docsy-bg flex min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 border-r border-[var(--border)] bg-[var(--bg-elevated)]/85 backdrop-blur-xl lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile drawer sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 border-r border-[var(--border-strong)] bg-[var(--bg-elevated)]">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky glass topbar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--bg)]/80 px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="lg:hidden">
              <BrandLogo compact />
            </div>
            {doc ? (
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate font-display text-sm font-bold text-[var(--text)] sm:text-base">
                    {doc.filename}
                  </span>
                  <span className="hidden rounded-full border border-indigo-400/35 bg-[var(--primary-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--primary)] sm:inline-block">
                    {doc.doc_label}
                  </span>
                </div>
                <div className="hidden text-[11px] text-[var(--text-subtle)] sm:block">
                  {doc.size_kb.toFixed(0)} KB · {doc.total_pages} pages
                  {doc.skipped_pages.length > 0 ? ` (${doc.skipped_pages.length} skipped)` : ""} · Hybrid RRF
                </div>
              </div>
            ) : (
              <span className="hidden text-xs font-medium text-[var(--text-muted)] lg:inline">
                Citation-grounded contract &amp; policy intelligence
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {doc && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setExportOpen((v) => !v)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--text)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Export</span>
                </button>
                {exportOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setExportOpen(false)}
                    />
                    <div className="absolute right-0 top-11 z-20 w-52 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-solid)] p-1.5 shadow-2xl">
                      {activeRisk?.ready && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              triggerDownload(
                                exportRiskMarkdown(doc.filename, activeRisk),
                                "docsy_risk_report.md",
                                "text/markdown"
                              );
                              setExportOpen(false);
                            }}
                            className="w-full rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-hover)] cursor-pointer"
                          >
                            Risk report (.md)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              triggerDownload(
                                exportRiskJson(doc.filename, activeRisk),
                                "docsy_risk_report.json",
                                "application/json"
                              );
                              setExportOpen(false);
                            }}
                            className="w-full rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-hover)] cursor-pointer"
                          >
                            Risk report (.json)
                          </button>
                        </>
                      )}
                      {activeChat.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            triggerDownload(
                              exportChatMarkdown(doc.filename, activeChat),
                              "docsy_chat.md",
                              "text/markdown"
                            );
                            setExportOpen(false);
                          }}
                          className="w-full rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-hover)] cursor-pointer"
                        >
                          Chat transcript (.md)
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          triggerDownload(
                            exportClausesCsv(clauses),
                            "docsy_clauses.csv",
                            "text/csv"
                          );
                          setExportOpen(false);
                        }}
                        className="w-full rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-hover)] cursor-pointer"
                      >
                        Clause index (.csv)
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
            <ThemeToggle />
          </div>
        </header>

        {/* Workspace content */}
        <main className="flex-1">
          {!doc ? (
            <WelcomeHero
              sampleAvailable={health?.sample_available !== false}
              loading={docLoading}
              error={docError}
              onUploadFile={(f) => handleUpload(f, "")}
              onLoadSample={() => handleSample("")}
            />
          ) : (
            <div className="mx-auto max-w-6xl space-y-5 px-4 pb-12 pt-5 sm:px-6">
              {/* KPI strip */}
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="glass-card p-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                    Pages indexed
                  </div>
                  <div className="font-display mt-1 text-2xl font-extrabold text-[var(--text)]">
                    {doc.indexed_pages}
                    <span className="ml-1.5 text-xs font-medium text-[var(--text-subtle)]">
                      / {doc.total_pages}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {doc.word_count.toLocaleString()} words extracted
                  </div>
                </div>

                <div className="glass-card p-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                    Clauses
                  </div>
                  <div className="font-display mt-1 text-2xl font-extrabold text-[var(--text)]">
                    {doc.clause_count}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {doc.sections.length} hierarchical sections
                  </div>
                </div>

                <div className="glass-card p-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                    Risk score
                  </div>
                  <div
                    className={`font-display mt-1 text-2xl font-extrabold ${
                      !activeRisk?.ready || activeRisk.score === null
                        ? "text-[var(--text)]"
                        : activeRisk.score < 34
                        ? "text-[var(--risk-low)]"
                        : activeRisk.score < 67
                        ? "text-[var(--risk-med)]"
                        : "text-[var(--risk-high)]"
                    }`}
                  >
                    {activeRisk?.ready && activeRisk.score !== null
                      ? `${activeRisk.score}/100`
                      : "—"}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {activeRisk?.ready ? activeRisk.level : "Not scanned yet"}
                  </div>
                </div>

                <div className="glass-card p-4">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                    Q&amp;A turns
                  </div>
                  <div className="font-display mt-1 text-2xl font-extrabold text-[var(--text)]">
                    {nQuestions}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {nQuestions > 0 ? `${nCited} with verified cites` : "Hybrid RRF ready"}
                  </div>
                </div>
              </div>

              {/* View switcher */}
              <div className="flex overflow-x-auto pb-1">
                <div className="inline-flex gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1">
                  {VIEWS.map((v) => {
                    const Icon = v.icon;
                    const active = view === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setView(v.id)}
                        className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm cursor-pointer ${
                          active
                            ? "bg-gradient-to-r from-indigo-500 to-violet-500 text-white shadow-md shadow-indigo-500/25"
                            : "text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {v.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {docError && (
                <div className="rounded-xl border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] px-4 py-2.5 text-sm text-[var(--risk-high)]">
                  {docError}
                </div>
              )}

              {/* Active view */}
              {view === "risk" && (
                <RiskView
                  patterns={patterns}
                  risk={activeRisk}
                  clauses={clauses}
                  loading={riskLoading}
                  error={riskError}
                  geminiConfigured={geminiConfigured}
                  onRunScan={handleRunRisk}
                  onInspect={setDrawer}
                  onAsk={handleAskFromAnywhere}
                />
              )}
              {view === "ask" && (
                <AskView
                  filename={doc.filename}
                  docType={doc.doc_type}
                  docLabel={doc.doc_label}
                  language={language}
                  topK={topK}
                  messages={activeChat}
                  loading={chatLoading}
                  geminiConfigured={geminiConfigured}
                  onSend={handleSendQuestion}
                  onClear={() =>
                    setChatsByDoc((prev) => ({ ...prev, [doc.doc_id]: [] }))
                  }
                  onFeedback={handleFeedback}
                  onInspect={setDrawer}
                />
              )}
              {view === "clauses" && (
                <ClausesView
                  docId={doc.doc_id}
                  docType={doc.doc_type}
                  clauses={clauses}
                  sections={doc.sections}
                  pageDensity={pageDensity}
                  onInspect={setDrawer}
                />
              )}
              {view === "pdf" && (
                <PdfViewerView
                  docId={doc.doc_id}
                  filename={doc.filename}
                  totalPages={doc.total_pages}
                  skippedPages={doc.skipped_pages}
                  clauses={clauses}
                  risk={activeRisk}
                  onInspect={setDrawer}
                  onAsk={handleAskFromAnywhere}
                />
              )}
            </div>
          )}
        </main>
      </div>

      {/* Right-side Clause & PDF Inspector Drawer */}
      {doc && (
        <ClauseDrawer
          docId={doc.doc_id}
          totalPages={doc.total_pages}
          target={drawer}
          onClose={() => setDrawer(null)}
          onAskAbout={handleAskFromAnywhere}
        />
      )}
    </div>
  );
}
