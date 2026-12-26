"use client";

import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  Download,
  FileText,
  Flag,
  GitCompareArrows,
  History,
  Keyboard,
  Lock,
  Menu,
  MessageSquare,
  Scale,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  askQuestion,
  clearHistoryChats,
  deleteHistoryDoc,
  fetchClauses,
  fetchHealth,
  fetchHistoryChats,
  fetchHistoryDocs,
  fetchKeyFacts,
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
  BookmarkItem,
  ChatMessage,
  ClauseItem,
  DocumentSummary,
  DrawerTarget,
  HealthInfo,
  KeyFactsResponse,
  Language,
  PageDensity,
  RiskPattern,
  RiskReport,
  SavedDocRecord,
  ViewId,
} from "@/lib/types";
import { AccountModal } from "./AccountModal";
import { AskView } from "./AskView";
import { useAuth } from "./AuthContext";
import { AuthScreen } from "./AuthScreen";
import { BrandLogo } from "./BrandLogo";
import { CourtroomBackdrop } from "./CourtroomBackdrop";
import { ClauseDrawer } from "./ClauseDrawer";
import { ClausesView } from "./ClausesView";
import { CommandPalette } from "./CommandPalette";
import { CompareView } from "./CompareView";
import { PdfViewerView } from "./PdfViewerView";
import { RiskView } from "./RiskView";
import { SavedNotesView } from "./SavedNotesView";
import { ShortcutsModal } from "./ShortcutsModal";
import { ThemeToggle } from "./ThemeToggle";
import { useToast } from "./Toast";
import { WelcomeHero } from "./WelcomeHero";

const BOOKMARKS_KEY = "docsy-bookmarks-v1";

const VIEWS: { id: ViewId; label: string; icon: typeof Flag }[] = [
  { id: "risk", label: "Risk report", icon: Flag },
  { id: "ask", label: "Ask DocSy", icon: MessageSquare },
  { id: "clauses", label: "Clauses", icon: FileText },
  { id: "pdf", label: "PDF viewer", icon: BookOpen },
  { id: "compare", label: "Compare", icon: GitCompareArrows },
  { id: "saved", label: "Saved", icon: Bookmark },
];

export function DocsyApp() {
  const fileRef = useRef<HTMLInputElement>(null);
  const { user, token, ready, refreshUser } = useAuth();
  const toast = useToast();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [patterns, setPatterns] = useState<RiskPattern[]>([]);
  const [savedDocs, setSavedDocs] = useState<SavedDocRecord[]>([]);
  const [doc, setDoc] = useState<DocumentSummary | null>(null);
  const [clauses, setClauses] = useState<ClauseItem[]>([]);
  const [pageDensity, setPageDensity] = useState<PageDensity[]>([]);
  const [factsByDoc, setFactsByDoc] = useState<Record<string, KeyFactsResponse>>({});
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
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

  const isMember = Boolean(user && user.role !== "guest");

  // Load browser-saved clause bookmarks once
  useEffect(() => {
    try {
      const raw = localStorage.getItem(BOOKMARKS_KEY);
      if (raw) setBookmarks(JSON.parse(raw) as BookmarkItem[]);
    } catch {
      // ignore storage failure
    }
  }, []);

  const persistBookmarks = useCallback((next: BookmarkItem[]) => {
    setBookmarks(next);
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage failure
    }
  }, []);

  const toggleBookmark = useCallback(
    (docId: string, filename: string, clause: ClauseItem) => {
      const exists = bookmarks.some(
        (b) => b.doc_id === docId && b.clause.chunk_id === clause.chunk_id
      );
      if (exists) {
        persistBookmarks(
          bookmarks.filter((b) => !(b.doc_id === docId && b.clause.chunk_id === clause.chunk_id))
        );
        toast.push("Bookmark removed", "info");
      } else {
        persistBookmarks([
          { doc_id: docId, filename, clause, note: "", created_at: new Date().toISOString() },
          ...bookmarks,
        ]);
        toast.push("Clause saved to checklist", "success", `[${clause.label}] added to Saved tab.`);
      }
    },
    [bookmarks, persistBookmarks, toast]
  );

  const updateBookmarkNote = useCallback(
    (docId: string, chunkId: string, note: string) => {
      persistBookmarks(
        bookmarks.map((b) =>
          b.doc_id === docId && b.clause.chunk_id === chunkId ? { ...b, note } : b
        )
      );
    },
    [bookmarks, persistBookmarks]
  );

  const removeBookmark = useCallback(
    (docId: string, chunkId: string) => {
      persistBookmarks(
        bookmarks.filter((b) => !(b.doc_id === docId && b.clause.chunk_id === chunkId))
      );
      toast.push("Bookmark removed", "info");
    },
    [bookmarks, persistBookmarks, toast]
  );

  // Sync preferred language when user loads
  useEffect(() => {
    if (user?.preferred_language) setLanguage(user.preferred_language);
  }, [user?.preferred_language]);

  // Initial API health & risk patterns
  useEffect(() => {
    fetchHealth()
      .then(setHealth)
      .catch(() =>
        setHealth({
          status: "offline",
          version: "3.0.0",
          model_loaded: false,
          gemini_configured: false,
          sample_available: true,
          indexed_docs: 0,
        })
      );
    fetchRiskPatterns().then(setPatterns).catch(() => {});
  }, []);

  // Clear local workspace overlays/state when user signs out
  useEffect(() => {
    if (ready && !user) {
      setDoc(null);
      setClauses([]);
      setPageDensity([]);
      setDrawer(null);
      setAccountOpen(false);
      setPaletteOpen(false);
      setShortcutsOpen(false);
    }
  }, [ready, user]);

  // Load saved library for signed-in member
  const reloadLibrary = useCallback(async () => {
    if (!token || !isMember) {
      setSavedDocs([]);
      return;
    }
    try {
      const list = await fetchHistoryDocs(token);
      setSavedDocs(list);
    } catch {
      // ignore transient error
    }
  }, [token, isMember]);

  useEffect(() => {
    reloadLibrary();
  }, [reloadLibrary]);

  // Global keyboard shortcuts (Cmd/Ctrl+K, ?, 1-4)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const inInput =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        (e.target as HTMLElement | null)?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      if (inInput) return;
      if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      } else if (doc && e.key === "1") {
        setView("risk");
      } else if (doc && e.key === "2") {
        setView("ask");
      } else if (doc && e.key === "3") {
        setView("clauses");
      } else if (doc && e.key === "4") {
        setView("pdf");
      } else if (doc && e.key === "5") {
        setView("compare");
      } else if (doc && e.key === "6") {
        setView("saved");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doc]);

  const hydrateDoc = useCallback(
    async (summary: DocumentSummary) => {
      setDoc(summary);
      setDocError(null);
      setRiskError(null);
      const [clRes, rkRes, ftRes, chRes] = await Promise.all([
        fetchClauses(summary.doc_id),
        fetchRisk(summary.doc_id, token).catch(() => null),
        fetchKeyFacts(summary.doc_id).catch(() => null),
        token && isMember
          ? fetchHistoryChats(token, summary.doc_id).catch(() => [])
          : Promise.resolve([]),
      ]);
      setClauses(clRes.clauses);
      setPageDensity(clRes.page_density);
      if (ftRes) {
        setFactsByDoc((prev) => ({ ...prev, [summary.doc_id]: ftRes }));
      }
      if (rkRes?.ready) {
        setRiskByDoc((prev) => ({ ...prev, [summary.doc_id]: rkRes }));
      }
      if (chRes.length > 0) {
        const restored: ChatMessage[] = [];
        for (const item of chRes) {
          restored.push({
            id: `u-${item.id}`,
            role: "user",
            content: item.question,
            timestamp: item.created_at,
          });
          restored.push({
            id: `a-${item.id}`,
            role: "assistant",
            question: item.question,
            answer: item.answer,
            followups: item.answer.abstained
              ? []
              : buildFollowups(item.question, summary.doc_type, item.answer.citations),
            timestamp: item.created_at,
          });
        }
        setChatsByDoc((prev) => ({ ...prev, [summary.doc_id]: restored }));
      }
      setSidebarOpen(false);
      reloadLibrary();
    },
    [token, isMember, reloadLibrary]
  );

  const handleUpload = useCallback(
    async (file: File, skipSpec = "") => {
      setDocLoading(true);
      setDocError(null);
      setLastFile(file);
      try {
        const summary = await uploadPdf(file, skipSpec, token);
        await hydrateDoc(summary);
        toast.push(
          "Document indexed",
          "success",
          `${summary.clause_count} clauses across ${summary.indexed_pages} pages ready.`
        );
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Could not upload PDF";
        setDocError(msg);
        toast.push("Upload failed", "error", msg);
      } finally {
        setDocLoading(false);
      }
    },
    [hydrateDoc, token, toast]
  );

  const handleSample = useCallback(
    async (skipSpec = "") => {
      setDocLoading(true);
      setDocError(null);
      setLastFile(null);
      try {
        const summary = await loadSamplePdf(skipSpec, token);
        await hydrateDoc(summary);
        toast.push(
          "Sample policy loaded",
          "success",
          `${summary.clause_count} clauses indexed via Hybrid RRF.`
        );
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Could not load sample PDF";
        setDocError(msg);
        toast.push("Load failed", "error", msg);
      } finally {
        setDocLoading(false);
      }
    },
    [hydrateDoc, token, toast]
  );

  const handleDeleteSaved = useCallback(
    async (docId: string) => {
      if (!token) return;
      try {
        await deleteHistoryDoc(token, docId);
        setSavedDocs((prev) => prev.filter((d) => d.doc_id !== docId));
        toast.push("Removed from library", "info");
      } catch {
        toast.push("Could not remove item", "error");
      }
    },
    [token, toast]
  );

  const handleRunRisk = useCallback(
    async (force = false) => {
      if (!doc || riskLoading) return;
      setRiskLoading(true);
      setRiskError(null);
      try {
        const res = await runRiskAnalysis(doc.doc_id, force, token);
        setRiskByDoc((prev) => ({ ...prev, [doc.doc_id]: res }));
        reloadLibrary();
        refreshUser();
        toast.push("Risk scan complete", "success", `Score: ${res.score}/100 (${res.level})`);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Risk scan failed";
        setRiskError(msg);
        toast.push("Risk scan failed", "error", msg);
      } finally {
        setRiskLoading(false);
      }
    },
    [doc, riskLoading, token, reloadLibrary, refreshUser, toast]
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
        const ans = await askQuestion(docId, question, topK, language, token);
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
        refreshUser();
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
    [doc, chatLoading, topK, language, token, refreshUser]
  );

  const handleClearChat = useCallback(async () => {
    if (!doc) return;
    setChatsByDoc((prev) => ({ ...prev, [doc.doc_id]: [] }));
    if (token && isMember) {
      await clearHistoryChats(token, doc.doc_id).catch(() => {});
    }
    toast.push("Chat cleared", "info");
  }, [doc, token, isMember, toast]);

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
      toast.push(fb === "up" ? "Marked helpful" : "Feedback recorded", "info");
    },
    [doc, toast]
  );

  const activeRisk = doc ? riskByDoc[doc.doc_id] || null : null;
  const activeChat = doc ? chatsByDoc[doc.doc_id] || [] : [];
  const nQuestions = activeChat.filter((m) => m.role === "user").length;
  const nCited = activeChat.filter(
    (m) => m.role === "assistant" && m.answer && m.answer.citations.length > 0
  ).length;
  const geminiConfigured = health ? health.gemini_configured : true;

  // Strict authentication gate: users must sign in before entering DocSy workspace
  if (!ready) {
    return (
      <div className="docsy-bg flex min-h-dvh flex-col items-center justify-center gap-5 px-6">
        <BrandLogo />
        <div className="h-1 w-36 overflow-hidden rounded-full bg-[var(--border-strong)]">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-[var(--text)]" />
        </div>
        <p className="text-xs font-medium text-[var(--text-subtle)]">
          Checking your session…
        </p>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen initialMode="login" embedded />;
  }

  const userInitials =
    user.name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || "")
      .join("") || "U";

  const sidebarContent = (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4">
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
      <div className="space-y-2">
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
          className="auth-cta-btn flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
        >
          <Upload className="h-3.5 w-3.5" />
          Upload PDF
        </button>

        {health?.sample_available !== false && (
          <button
            type="button"
            disabled={docLoading}
            onClick={() => handleSample("")}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text-muted)] transition hover:border-[var(--text)] hover:text-[var(--text)] cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--emerald)]" />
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

      {/* Saved Library (for signed-in members) */}
      {isMember && (
        <div className="space-y-2 border-t border-[var(--border)] pt-3.5">
          <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
            <span className="inline-flex items-center gap-1.5">
              <History className="h-3 w-3" />
              Saved library
            </span>
            <span>{savedDocs.length}</span>
          </div>
          {savedDocs.length === 0 ? (
            <p className="rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/35 p-2.5 text-[11px] text-[var(--text-subtle)]">
              Documents you analyze will appear here.
            </p>
          ) : (
            <div className="space-y-1.5">
              {savedDocs.slice(0, 6).map((sd) => (
                <div
                  key={sd.doc_id}
                  className={`group flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-[11px] transition ${
                    doc?.doc_id === sd.doc_id
                      ? "border-[var(--primary)] bg-[var(--primary-soft)]"
                      : "border-[var(--border)] bg-[var(--surface)]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (sd.is_sample) handleSample("");
                      else toast.push("Re-upload PDF to view pages", "info", sd.filename);
                    }}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div className="truncate font-medium text-[var(--text)]">{sd.filename}</div>
                    <div className="flex items-center gap-1.5 text-[10px] text-[var(--text-subtle)]">
                      <span>{sd.clause_count} clauses</span>
                      {sd.risk_score !== null && (
                        <span className="font-mono font-semibold text-[var(--primary)]">
                          · {sd.risk_score}/100
                        </span>
                      )}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSaved(sd.doc_id)}
                    aria-label={`Remove ${sd.filename}`}
                    className="rounded-md p-1 text-[var(--text-subtle)] opacity-60 hover:bg-[var(--risk-high-bg)] hover:text-[var(--risk-high)] hover:opacity-100 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Preferences */}
      <div className="space-y-3 border-t border-[var(--border)] pt-3.5">
        <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--text-subtle)]">
          Answer language
        </div>
        <div className="grid grid-cols-3 gap-0.5 rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/70 p-1">
          {(["English", "Hindi", "Hinglish"] as Language[]).map((lang) => (
            <button
              key={lang}
              type="button"
              onClick={() => setLanguage(lang)}
              className={`rounded-lg px-1 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                language === lang
                  ? "bg-[var(--cta-bg)] text-[var(--cta-fg)] shadow-sm"
                  : "text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              {lang}
            </button>
          ))}
        </div>

        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-muted)]">Clauses per answer (k)</span>
            <span className="rounded-md bg-[var(--surface-hover)] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--text)]">
              {topK}
            </span>
          </div>
          <input
            type="range"
            min={2}
            max={8}
            value={topK}
            onChange={(e) => setTopK(Number(e.target.value))}
            aria-label="Clauses per answer"
            className="docsy-slider w-full"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="skip-pages-input" className="block text-xs text-[var(--text-muted)]">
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
      <div className="mt-auto space-y-2 border-t border-[var(--border)] pt-3.5 text-[11px] text-[var(--text-subtle)]">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2 items-center justify-center">
            {health?.status === "ok" && (
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-55" />
            )}
            <span
              className={`relative h-2 w-2 rounded-full ${
                health?.status === "ok" ? "bg-[var(--emerald)]" : "bg-amber-400"
              }`}
            />
          </span>
          <span className="font-medium text-[var(--text-muted)]">
            API {health?.status === "ok" ? "online" : health ? "offline" : "connecting…"}
          </span>
        </div>
        <div className="flex items-start gap-2 leading-relaxed">
          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>Free Gemini tier: public PDFs only.</span>
        </div>
        <div className="flex items-start gap-2 leading-relaxed">
          <Scale className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>AI-generated review. Not legal advice.</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="docsy-bg relative flex min-h-dvh">
      {/* Unified animated silk backdrop (toned down subtly behind workspace) */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-60">
        <CourtroomBackdrop />
      </div>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 z-20 hidden h-dvh w-64 shrink-0 border-r border-[var(--border)] bg-[var(--bg-elevated)]/78 backdrop-blur-2xl lg:block">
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
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Sticky glass topbar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--bg)]/72 px-4 py-3 backdrop-blur-2xl sm:px-6">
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
                  <span className="hidden rounded-full border border-[var(--border-strong)] bg-[var(--primary-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--text)] sm:inline-block">
                    {doc.doc_label}
                  </span>
                </div>
                <div className="hidden text-[11px] text-[var(--text-subtle)] sm:block">
                  {doc.size_kb.toFixed(0)} KB · {doc.total_pages} pages
                  {doc.skipped_pages.length > 0 ? ` (${doc.skipped_pages.length} skipped)` : ""} · Hybrid RRF
                </div>
              </div>
            ) : (
              <nav className="hidden items-center gap-5 text-xs font-medium text-[var(--text-muted)] md:flex">
                <a href="#features" className="transition hover:text-[var(--text)]">
                  Features
                </a>
                <a href="#benchmark" className="transition hover:text-[var(--text)]">
                  Benchmark
                </a>
                <a href="#faq" className="transition hover:text-[var(--text)]">
                  FAQ
                </a>
              </nav>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Command palette button */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command palette"
              className="hidden h-9 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)] sm:inline-flex cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search…</span>
              <span className="kbd">⌘K</span>
            </button>

            <button
              type="button"
              onClick={() => setShortcutsOpen(true)}
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
              className="hidden h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)] md:inline-flex cursor-pointer"
            >
              <Keyboard className="h-4 w-4" />
            </button>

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
                    <div className="fixed inset-0 z-10" onClick={() => setExportOpen(false)} />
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
                              toast.push("Downloaded risk report (.md)", "success");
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
                              toast.push("Downloaded risk report (.json)", "success");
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
                            toast.push("Downloaded chat transcript (.md)", "success");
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
                          toast.push("Downloaded clause index (.csv)", "success");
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

            {user && (
              <button
                type="button"
                onClick={() => setAccountOpen(true)}
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] pl-1.5 pr-3 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--primary)] cursor-pointer"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--cta-bg)] font-display text-[10px] font-bold text-[var(--cta-fg)]">
                  {userInitials}
                </span>
                <span className="hidden max-w-[96px] truncate sm:inline">
                  {user.name.split(" ")[0]}
                </span>
              </button>
            )}
          </div>
        </header>

        {/* Workspace content */}
        <main className="flex-1">
          {!doc ? (
            <WelcomeHero
              sampleAvailable={health?.sample_available !== false}
              loading={docLoading}
              error={docError}
              isSignedIn={Boolean(user)}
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
                            ? "bg-[var(--cta-bg)] text-[var(--cta-fg)] shadow-sm"
                            : "text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {v.label}
                        {v.id === "saved" && bookmarks.length > 0 && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] leading-none ${
                              active ? "bg-white/25 text-white" : "bg-[var(--primary-soft)] text-[var(--primary)]"
                            }`}
                          >
                            {bookmarks.length}
                          </span>
                        )}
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
                  filename={doc.filename}
                  patterns={patterns}
                  risk={activeRisk}
                  clauses={clauses}
                  facts={factsByDoc[doc.doc_id] || null}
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
                  onClear={handleClearChat}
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
              {view === "compare" && (
                <CompareView docId={doc.doc_id} filename={doc.filename} />
              )}
              {view === "saved" && (
                <SavedNotesView
                  bookmarks={bookmarks}
                  onUpdateNote={updateBookmarkNote}
                  onRemove={removeBookmark}
                  onInspect={setDrawer}
                  onAsk={handleAskFromAnywhere}
                />
              )}
            </div>
          )}
        </main>
      </div>

      {/* Overlays */}
      {doc && (
        <ClauseDrawer
          docId={doc.doc_id}
          totalPages={doc.total_pages}
          target={drawer}
          isBookmarked={
            drawer
              ? bookmarks.some(
                  (b) => b.doc_id === doc.doc_id && b.clause.chunk_id === drawer.clause.chunk_id
                )
              : false
          }
          onToggleBookmark={
            drawer ? () => toggleBookmark(doc.doc_id, doc.filename, drawer.clause) : undefined
          }
          onClose={() => setDrawer(null)}
          onAskAbout={handleAskFromAnywhere}
        />
      )}

      <CommandPalette
        open={paletteOpen}
        hasDoc={Boolean(doc)}
        isSignedIn={Boolean(user)}
        clauses={clauses}
        onClose={() => setPaletteOpen(false)}
        onSelectView={setView}
        onLoadSample={() => handleSample("")}
        onRunRisk={() => handleRunRisk(Boolean(activeRisk?.ready))}
        onInspectClause={setDrawer}
        onOpenAccount={() => setAccountOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <AccountModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        onLanguageChange={setLanguage}
      />
    </div>
  );
}
