"use client";

import {
  Bookmark,
  BookOpen,
  Download,
  FileText,
  Flag,
  GitCompareArrows,
  Home,
  Keyboard,
  Lock,
  MessageSquare,
  Scale,
  Search,
  SlidersHorizontal,
  Sparkles,
  Upload,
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

const NAV_TABS: { id: "home" | ViewId; label: string; icon: typeof Home; desc: string }[] = [
  { id: "home", label: "Home", icon: Home, desc: "Upload a PDF or open a recent document." },
  {
    id: "risk",
    label: "Risk",
    icon: Flag,
    desc: "Scan 10 consumer contract traps — waiting periods, caps, penalties, and exclusions — with an executive 0–100 score.",
  },
  {
    id: "ask",
    label: "Ask",
    icon: MessageSquare,
    desc: "Ask questions in English, Hindi, or Hinglish and get plain-language answers tied straight to exact PDF pages.",
  },
  {
    id: "compare",
    label: "Compare",
    icon: GitCompareArrows,
    desc: "Put two policies or contracts side-by-side to catch missing protections and stricter terms immediately.",
  },
  {
    id: "clauses",
    label: "Clauses",
    icon: FileText,
    desc: "Explore every extracted section hierarchically and test BM25 vs vector Hybrid Search rankings.",
  },
  {
    id: "pdf",
    label: "PDF",
    icon: BookOpen,
    desc: "Browse actual rendered PDF pages with matched clauses and flagged traps highlighted in place.",
  },
  {
    id: "saved",
    label: "Saved",
    icon: Bookmark,
    desc: "Review your bookmarked clauses, personal notes, and checklist items across sessions.",
  },
];

export function DocsyApp() {
  const fileRef = useRef<HTMLInputElement>(null);
  const { user, token, ready, refreshUser } = useAuth();
  const toast = useToast();

  const [settingsOpen, setSettingsOpen] = useState(false);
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

  const [activeTab, setActiveTab] = useState<"home" | ViewId>("home");
  const view: ViewId = activeTab === "home" ? "risk" : activeTab;
  const setView = useCallback((v: ViewId) => setActiveTab(v), []);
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

  const clearAllBookmarks = useCallback(() => {
    persistBookmarks([]);
    toast.push("All bookmarks cleared", "info");
  }, [persistBookmarks, toast]);

  const toggleTheme = useCallback(() => {
    const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("docsy-theme-v2", next);
    } catch {
      // ignore storage errors
    }
  }, []);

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
      setSettingsOpen(false);
      setExportOpen(false);
      setActiveTab("home");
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

  // Global keyboard shortcuts (Cmd/Ctrl+K, Esc, ?, U, 0-6)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSettingsOpen(false);
        setExportOpen(false);
        return;
      }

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
      } else if (e.key.toLowerCase() === "u") {
        e.preventDefault();
        fileRef.current?.click();
      } else if (e.key === "0") {
        setActiveTab("home");
      } else if (e.key === "1") {
        setActiveTab("risk");
      } else if (e.key === "2") {
        setActiveTab("ask");
      } else if (e.key === "3") {
        setActiveTab("clauses");
      } else if (e.key === "4") {
        setActiveTab("pdf");
      } else if (e.key === "5") {
        setActiveTab("compare");
      } else if (e.key === "6") {
        setActiveTab("saved");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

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
      setActiveTab((cur) => (cur === "home" ? "risk" : cur));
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

  const activeTabMeta = NAV_TABS.find((t) => t.id === activeTab) || NAV_TABS[0];

  const renderTabBar = (mobile = false) => (
    <nav
      aria-label="Workspace sections"
      className={
        mobile
          ? "flex items-center gap-1 overflow-x-auto border-t border-[var(--border)] px-3 py-2 lg:hidden"
          : "hidden items-center gap-0.5 rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/65 p-1 lg:flex"
      }
    >
      {NAV_TABS.map((t) => {
        const Icon = t.icon;
        const isActive = activeTab === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              isActive
                ? "bg-[var(--cta-bg)] text-[var(--cta-fg)] shadow-sm"
                : "text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{t.label}</span>
            {t.id === "saved" && bookmarks.length > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[9.5px] leading-none ${
                  isActive
                    ? "bg-[var(--cta-fg)]/20 text-[var(--cta-fg)]"
                    : "bg-[var(--primary-soft)] text-[var(--text)]"
                }`}
              >
                {bookmarks.length}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="docsy-bg relative flex min-h-dvh flex-col">
      {/* Hidden shared PDF upload input */}
      <input
        ref={fileRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleUpload(f, "");
          e.target.value = "";
        }}
      />

      {/* Unified animated silk backdrop (toned down subtly behind workspace) */}
      <div className="pointer-events-none fixed inset-0 z-0 opacity-60">
        <CourtroomBackdrop />
      </div>

      {/* Sleek full-width frosted top navbar — zero left sidebar */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/78 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          {/* Brand → Home */}
          <button
            type="button"
            onClick={() => setActiveTab("home")}
            className="shrink-0 cursor-pointer text-left transition-transform hover:scale-[1.01]"
          >
            <BrandLogo showTagline={false} />
          </button>

          {/* Center horizontal feature tabs */}
          {renderTabBar(false)}

          {/* Right action controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              disabled={docLoading}
              onClick={() => fileRef.current?.click()}
              title="Upload PDF"
              className="auth-cta-btn inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60 sm:px-3"
            >
              <Upload className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Upload</span>
            </button>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Search commands"
              title="Command palette (Ctrl+K)"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 text-xs text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)] cursor-pointer sm:px-2.5"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="kbd hidden xl:inline-flex">⌘K</span>
            </button>

            {/* Analysis Preferences popover (replaces bulky sidebar controls) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen((v) => !v);
                  setExportOpen(false);
                }}
                aria-label="Analysis settings"
                title="Language, clauses & status"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition cursor-pointer ${
                  settingsOpen
                    ? "border-[var(--text)] bg-[var(--surface-hover)] text-[var(--text)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
              </button>

              {settingsOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setSettingsOpen(false)} />
                  <div className="animate-modal absolute right-0 top-10 z-20 w-72 space-y-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-solid)] p-4 shadow-2xl">
                    <div className="space-y-2">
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
                    </div>

                    <div className="space-y-2">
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
                          className="h-8 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 font-mono text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--text)] focus:outline-none"
                        />
                        {doc && (
                          <button
                            type="button"
                            disabled={docLoading}
                            onClick={() => {
                              setSettingsOpen(false);
                              lastFile ? handleUpload(lastFile, skipPages) : handleSample(skipPages);
                            }}
                            className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface-hover)] px-2.5 text-[11px] font-semibold text-[var(--text)] cursor-pointer"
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
                            setSettingsOpen(false);
                            handleSample("15-19");
                          }}
                          className="text-[11px] font-medium text-[var(--emerald)] hover:underline cursor-pointer"
                        >
                          Skip sample rate tables (15–19)
                        </button>
                      )}
                    </div>

                    <div className="space-y-1.5 border-t border-[var(--border)] pt-3 text-[11px] text-[var(--text-subtle)]">
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            health?.status === "ok" ? "bg-[var(--emerald)]" : "bg-amber-400"
                          }`}
                        />
                        <span className="font-medium text-[var(--text-muted)]">
                          API {health?.status === "ok" ? "online" : health ? "offline" : "connecting…"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Lock className="h-3 w-3 shrink-0" />
                        <span>Free Gemini tier: public PDFs only</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Scale className="h-3 w-3 shrink-0" />
                        <span>AI review, not legal advice</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSettingsOpen(false);
                          setShortcutsOpen(true);
                        }}
                        className="mt-1 inline-flex items-center gap-1.5 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                      >
                        <Keyboard className="h-3 w-3" />
                        Keyboard shortcuts (?)
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            {doc && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setExportOpen((v) => !v);
                    setSettingsOpen(false);
                  }}
                  aria-label="Export document reports"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden xl:inline">Export</span>
                </button>
                {exportOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setExportOpen(false)} />
                    <div className="animate-modal absolute right-0 top-10 z-20 w-52 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-solid)] p-1.5 shadow-2xl">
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
                className="inline-flex h-8 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] pl-1 pr-2.5 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--text)] cursor-pointer"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--cta-bg)] font-display text-[10px] font-bold text-[var(--cta-fg)]">
                  {userInitials}
                </span>
                <span className="hidden max-w-[84px] truncate sm:inline">
                  {user.name.split(" ")[0]}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile scrollable feature tabs */}
        {renderTabBar(true)}
      </header>

      {/* Main full-width workspace content */}
      <main className="relative z-10 flex-1">
        {activeTab === "home" ? (
          <WelcomeHero
            sampleAvailable={health?.sample_available !== false}
            loading={docLoading}
            error={docError}
            savedDocs={isMember ? savedDocs : []}
            activeDocId={doc?.doc_id || null}
            onUploadFile={(f) => handleUpload(f, "")}
            onLoadSample={() => handleSample("")}
            onSelectTab={(t) => setActiveTab(t)}
            onDeleteSaved={handleDeleteSaved}
            onOpenSaved={(sd) => {
              if (sd.is_sample) handleSample("");
              else toast.push("Re-upload PDF to view pages", "info", sd.filename);
            }}
          />
        ) : activeTab === "saved" && !doc ? (
          <div className="mx-auto max-w-5xl px-4 pb-12 pt-6 sm:px-6">
            <SavedNotesView
              bookmarks={bookmarks}
              onUpdateNote={updateBookmarkNote}
              onRemove={removeBookmark}
              onClearAll={clearAllBookmarks}
              onInspect={(target) => {
                setDrawer(target);
                toast.push("Load the document to preview its PDF page", "info", target.clause.label);
              }}
              onAsk={() => setActiveTab("ask")}
            />
          </div>
        ) : !doc ? (
          /* Friendly tailored feature starter when tapping Risk/Ask/Compare/Clauses/PDF before loading a PDF */
          <div className="mx-auto flex min-h-[calc(100dvh-110px)] max-w-3xl items-center px-4 py-10 sm:px-6 animate-fade-up">
            <div className="glass-card card-glaze w-full p-8 text-center sm:p-10">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-hover)] text-[var(--text)]">
                {(() => {
                  const TabIcon = activeTabMeta.icon;
                  return <TabIcon className="h-5 w-5" />;
                })()}
              </div>
              <h1 className="font-display mt-4 text-2xl font-extrabold text-[var(--text)] sm:text-3xl">
                {activeTabMeta.label} needs a document
              </h1>
              <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[var(--text-muted)]">
                {activeTabMeta.desc}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={docLoading}
                  onClick={() => fileRef.current?.click()}
                  className="auth-cta-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  <Upload className="h-4 w-4" />
                  Upload PDF
                </button>
                {health?.sample_available !== false && (
                  <button
                    type="button"
                    disabled={docLoading}
                    onClick={() => handleSample("")}
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 py-2.5 text-sm font-semibold text-[var(--text)] transition hover:border-[var(--emerald)] hover:bg-[var(--emerald-soft)] cursor-pointer disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4 text-[var(--emerald)]" />
                    Try sample health policy
                  </button>
                )}
              </div>
              {docError && (
                <p className="mt-4 text-xs font-medium text-[var(--risk-high)]">{docError}</p>
              )}
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-6xl space-y-5 px-4 pb-12 pt-5 sm:px-6">
            {/* Active document header strip */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="truncate font-display text-base font-bold text-[var(--text)] sm:text-lg">
                  {doc.filename}
                </span>
                <span className="hidden rounded-full border border-[var(--border-strong)] bg-[var(--primary-soft)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--text)] sm:inline-block">
                  {doc.doc_label}
                </span>
              </div>
              <span className="text-[11px] text-[var(--text-subtle)]">
                {doc.size_kb.toFixed(0)} KB · {doc.total_pages} pages
                {doc.skipped_pages.length > 0 ? ` (${doc.skipped_pages.length} skipped)` : ""} · {language}
              </span>
            </div>

            {/* Interactive KPI strip — click any card to jump to its view */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <button
                type="button"
                onClick={() => setActiveTab("pdf")}
                className="glass-card glass-card-hover p-4 text-left cursor-pointer"
              >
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
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("clauses")}
                className="glass-card glass-card-hover p-4 text-left cursor-pointer"
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                  Clauses
                </div>
                <div className="font-display mt-1 text-2xl font-extrabold text-[var(--text)]">
                  {doc.clause_count}
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  {doc.sections.length} hierarchical sections
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("risk")}
                className="glass-card glass-card-hover p-4 text-left cursor-pointer"
              >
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
                  {activeRisk?.ready ? activeRisk.level : "Click to scan"}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("ask")}
                className="glass-card glass-card-hover p-4 text-left cursor-pointer"
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                  Q&amp;A turns
                </div>
                <div className="font-display mt-1 text-2xl font-extrabold text-[var(--text)]">
                  {nQuestions}
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  {nQuestions > 0 ? `${nCited} with verified cites` : "Click to ask"}
                </div>
              </button>
            </div>

            {docError && (
              <div className="rounded-xl border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] px-4 py-2.5 text-sm text-[var(--risk-high)]">
                {docError}
              </div>
            )}

            {/* Active feature view */}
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
                onClearAll={clearAllBookmarks}
                onInspect={setDrawer}
                onAsk={handleAskFromAnywhere}
              />
            )}
          </div>
        )}
      </main>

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
        onSelectHome={() => setActiveTab("home")}
        onSelectView={setView}
        onUploadPdf={() => fileRef.current?.click()}
        onLoadSample={() => handleSample("")}
        onRunRisk={() => handleRunRisk(Boolean(activeRisk?.ready))}
        onSetLanguage={setLanguage}
        onToggleTheme={toggleTheme}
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
