"use client";

import {
  Bookmark,
  BookOpen,
  Download,
  FileText,
  Flag,
  GitCompareArrows,
  Home,
  Lock,
  MessageSquare,
  Scale,
  SlidersHorizontal,
  Upload,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { useAuth } from "./AuthContext";
import { AuthScreen } from "./AuthScreen";
import { BrandLogo } from "./BrandLogo";
import { CourtroomBackdrop } from "./CourtroomBackdrop";
import { ErrorBoundary } from "./ErrorBoundary";
import { TabEmptyStarter } from "./TabEmptyStarter";
import { ThemeToggle } from "./ThemeToggle";
import { useToast } from "./Toast";
import { WelcomeHero } from "./WelcomeHero";

function ViewSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="glass-card h-20 p-5">
        <div className="h-4 w-40 rounded bg-[var(--border-strong)]" />
        <div className="mt-2.5 h-3 w-72 max-w-full rounded bg-[var(--border)]" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="glass-card h-44" />
        <div className="glass-card h-44" />
      </div>
    </div>
  );
}

const loadRiskView = () => import("./RiskView").then((m) => ({ default: m.RiskView }));
const loadAskView = () => import("./AskView").then((m) => ({ default: m.AskView }));
const loadClausesView = () => import("./ClausesView").then((m) => ({ default: m.ClausesView }));
const loadCompareView = () => import("./CompareView").then((m) => ({ default: m.CompareView }));
const loadPdfViewerView = () => import("./PdfViewerView").then((m) => ({ default: m.PdfViewerView }));
const loadSavedNotesView = () => import("./SavedNotesView").then((m) => ({ default: m.SavedNotesView }));
const loadClauseDrawer = () => import("./ClauseDrawer").then((m) => ({ default: m.ClauseDrawer }));
const loadAccountModal = () => import("./AccountModal").then((m) => ({ default: m.AccountModal }));

const RiskView = dynamic(loadRiskView, { loading: ViewSkeleton });
const AskView = dynamic(loadAskView, { loading: ViewSkeleton });
const ClausesView = dynamic(loadClausesView, { loading: ViewSkeleton });
const CompareView = dynamic(loadCompareView, { loading: ViewSkeleton });
const PdfViewerView = dynamic(loadPdfViewerView, { loading: ViewSkeleton });
const SavedNotesView = dynamic(loadSavedNotesView, { loading: ViewSkeleton });
const ClauseDrawer = dynamic(loadClauseDrawer);
const AccountModal = dynamic(loadAccountModal);

const PREFETCH_MAP: Partial<Record<"home" | ViewId, () => Promise<unknown>>> = {
  risk: loadRiskView,
  ask: loadAskView,
  clauses: loadClausesView,
  compare: loadCompareView,
  pdf: loadPdfViewerView,
  saved: loadSavedNotesView,
};

const BOOKMARKS_KEY = "docsy-bookmarks-v1";

const NAV_TABS: { id: "home" | ViewId; label: string; icon: typeof Home; desc: string }[] = [
  { id: "home", label: "Home", icon: Home, desc: "Pick a PDF file or try the sample policy." },
  {
    id: "risk",
    label: "Risks",
    icon: Flag,
    desc: "Upload any contract or policy to spot extra charges, waiting times, penalties, and hidden rules in seconds.",
  },
  {
    id: "ask",
    label: "Ask",
    icon: MessageSquare,
    desc: "Type any question in simple English, Hindi, or Hinglish and get a clear answer with the exact PDF page.",
  },
  {
    id: "compare",
    label: "Compare",
    icon: GitCompareArrows,
    desc: "Put two PDFs side-by-side so you can easily see what one covers and the other leaves out.",
  },
  {
    id: "clauses",
    label: "Terms",
    icon: FileText,
    desc: "Read every section of your PDF in an easy, organized list and search any word fast.",
  },
  {
    id: "pdf",
    label: "PDF",
    icon: BookOpen,
    desc: "View the actual PDF pages with important and risky lines highlighted right on the page.",
  },
  {
    id: "saved",
    label: "Saved",
    icon: Bookmark,
    desc: "Keep important lines and your own notes here so you remember what to ask before signing.",
  },
];

export function DocsyApp() {
  const fileRef = useRef<HTMLInputElement>(null);
  const { user, token, ready, refreshUser } = useAuth();
  const toast = useToast();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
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
  const [clausesMode, setClausesMode] = useState<"browse" | "lab">("browse");
  const [autoCompareSample, setAutoCompareSample] = useState(false);
  const pendingAskRef = useRef<string | null>(null);
  const view: ViewId = activeTab === "home" ? "risk" : activeTab;
  const setView = useCallback((v: ViewId) => setActiveTab(v), []);
  const [language, setLanguage] = useState<Language>("English");
  const [topK, setTopK] = useState(4);
  const [skipPages, setSkipPages] = useState("");
  const [lastFile, setLastFile] = useState<File | null>(null);

  const [docLoading, setDocLoading] = useState(false);
  const [hydrating, setHydrating] = useState(false);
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

  const bookmarksRef = useRef<BookmarkItem[]>([]);
  const noteFlushTimerRef = useRef<number | null>(null);
  useEffect(() => {
    bookmarksRef.current = bookmarks;
  }, [bookmarks]);

  useEffect(() => {
    return () => {
      if (noteFlushTimerRef.current) window.clearTimeout(noteFlushTimerRef.current);
    };
  }, []);

  const persistBookmarks = useCallback(
    (updater: BookmarkItem[] | ((prev: BookmarkItem[]) => BookmarkItem[]), debounce = false) => {
      const next = typeof updater === "function" ? updater(bookmarksRef.current) : updater;
      bookmarksRef.current = next;
      setBookmarks(next);
      const write = () => {
        try {
          localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarksRef.current));
        } catch {
          // ignore storage failure
        }
      };
      if (debounce) {
        if (noteFlushTimerRef.current) window.clearTimeout(noteFlushTimerRef.current);
        noteFlushTimerRef.current = window.setTimeout(write, 220);
      } else {
        if (noteFlushTimerRef.current) window.clearTimeout(noteFlushTimerRef.current);
        write();
      }
    },
    []
  );

  const toggleBookmark = useCallback(
    (docId: string, filename: string, clause: ClauseItem) => {
      const exists = bookmarksRef.current.some(
        (b) => b.doc_id === docId && b.clause.chunk_id === clause.chunk_id
      );
      if (exists) {
        persistBookmarks((prev) =>
          prev.filter((b) => !(b.doc_id === docId && b.clause.chunk_id === clause.chunk_id))
        );
        toast.push("Bookmark removed", "info");
      } else {
        persistBookmarks((prev) => [
          { doc_id: docId, filename, clause, note: "", created_at: new Date().toISOString() },
          ...prev,
        ]);
        toast.push("Saved to checklist", "success", `[${clause.label}] added to Saved tab.`);
      }
    },
    [persistBookmarks, toast]
  );

  const addCustomBookmark = useCallback(
    (title: string, label = "Reminder", silent = false) => {
      const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const fakeClause: ClauseItem = {
        chunk_id: id,
        clause_id: null,
        label,
        heading: title,
        text: "",
        page_start: 1,
        page_end: 1,
        words: 0,
        section: "custom",
      };
      persistBookmarks((prev) => [
        {
          doc_id: "custom",
          filename: label,
          clause: fakeClause,
          note: "",
          created_at: new Date().toISOString(),
          done: false,
          isCustom: true,
        },
        ...prev,
      ]);
      if (!silent) toast.push("Added to checklist", "success");
    },
    [persistBookmarks, toast]
  );

  const toggleBookmarkDone = useCallback(
    (docId: string, chunkId: string) => {
      persistBookmarks((prev) =>
        prev.map((b) =>
          b.doc_id === docId && b.clause.chunk_id === chunkId ? { ...b, done: !b.done } : b
        )
      );
    },
    [persistBookmarks]
  );

  const updateBookmarkNote = useCallback(
    (docId: string, chunkId: string, note: string) => {
      persistBookmarks(
        (prev) =>
          prev.map((b) =>
            b.doc_id === docId && b.clause.chunk_id === chunkId ? { ...b, note } : b
          ),
        true
      );
    },
    [persistBookmarks]
  );

  const removeBookmark = useCallback(
    (docId: string, chunkId: string) => {
      persistBookmarks((prev) =>
        prev.filter((b) => !(b.doc_id === docId && b.clause.chunk_id === chunkId))
      );
      toast.push("Item removed", "info");
    },
    [persistBookmarks, toast]
  );

  const clearAllBookmarks = useCallback(() => {
    persistBookmarks([]);
    toast.push("All saved items cleared", "info");
  }, [persistBookmarks, toast]);

  const activeBookmarkedIds = useMemo(() => {
    if (!doc) return new Set<string>();
    return new Set(
      bookmarks.filter((b) => b.doc_id === doc.doc_id).map((b) => b.clause.chunk_id)
    );
  }, [bookmarks, doc]);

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

  // Close open dropdown menus on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSettingsOpen(false);
        setExportOpen(false);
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
      setActiveTab((cur) => (cur === "home" ? "risk" : cur));
      setHydrating(true);

      const clPromise = fetchClauses(summary.doc_id)
        .then((clRes) => {
          setClauses(clRes.clauses);
          setPageDensity(clRes.page_density);
        })
        .catch(() => {});

      const ftPromise = fetchKeyFacts(summary.doc_id)
        .then((ftRes) => {
          if (ftRes) setFactsByDoc((prev) => ({ ...prev, [summary.doc_id]: ftRes }));
        })
        .catch(() => {});

      const rkPromise = fetchRisk(summary.doc_id, token)
        .then((rkRes) => {
          if (rkRes?.ready) setRiskByDoc((prev) => ({ ...prev, [summary.doc_id]: rkRes }));
        })
        .catch(() => {});

      const chPromise =
        token && isMember
          ? fetchHistoryChats(token, summary.doc_id)
              .then((chRes) => {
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
              })
              .catch(() => {})
          : Promise.resolve();

      await Promise.all([clPromise, ftPromise, rkPromise, chPromise]);
      setHydrating(false);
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
    async (skipSpec = "", variant: "a" | "b" = "a") => {
      setDocLoading(true);
      setDocError(null);
      setLastFile(null);
      try {
        const summary = await loadSamplePdf(skipSpec, token, variant);
        await hydrateDoc(summary);
        toast.push(
          variant === "b" ? "Sample Plan B loaded" : "Sample policy loaded",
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

  // Auto-submit starter question when user clicks one inside Ask empty state
  useEffect(() => {
    if (doc && activeTab === "ask" && pendingAskRef.current && !chatLoading) {
      const q = pendingAskRef.current;
      pendingAskRef.current = null;
      handleSendQuestion(q);
    }
  }, [doc, activeTab, chatLoading, handleSendQuestion]);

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
            onMouseEnter={() => PREFETCH_MAP[t.id]?.()}
            onFocus={() => PREFETCH_MAP[t.id]?.()}
            onClick={() => setActiveTab(t.id)}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition-all duration-150 cursor-pointer ${
              isActive
                ? "bg-[var(--cta-bg)] text-[var(--cta-fg)] shadow-[0_2px_12px_rgba(16,185,129,0.22)]"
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
      {(docLoading || hydrating || riskLoading || chatLoading) && (
        <div className="top-progress-line" role="progressbar" aria-label="Loading" />
      )}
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

      {/* Unified 60fps interactive wave + volumetric spotlight backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <CourtroomBackdrop />
      </div>

      {/* Sleek full-width frosted top navbar — uniform h-9 controls */}
      <header className="anim-header header-glow-edge sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/64 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          {/* Brand → Home */}
          <button
            type="button"
            onClick={() => setActiveTab("home")}
            className="group shrink-0 cursor-pointer text-left transition-transform duration-200 hover:scale-[1.02]"
          >
            <BrandLogo showTagline={false} />
          </button>

          {/* Center horizontal feature tabs */}
          {renderTabBar(false)}

          {/* Right action controls — exact uniform h-9 height & single focal CTA on Home */}
          <div className="flex items-center gap-2">
            {(activeTab !== "home" || Boolean(doc)) && (
              <button
                type="button"
                disabled={docLoading}
                onClick={() => fileRef.current?.click()}
                title="Upload a PDF file"
                className="auth-cta-btn inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Upload PDF</span>
              </button>
            )}

            {/* Simple Language & Settings popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setSettingsOpen((v) => !v);
                  setExportOpen(false);
                }}
                aria-label="Language and settings"
                title="Language & settings"
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition cursor-pointer ${
                  settingsOpen
                    ? "border-[var(--text)] bg-[var(--surface-hover)] text-[var(--text)]"
                    : "border-[var(--border)] bg-[var(--surface)]/80 text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">{language}</span>
              </button>

              {settingsOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setSettingsOpen(false)} />
                  <div className="animate-modal absolute right-0 top-11 z-20 w-72 space-y-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-solid)] p-4 shadow-2xl">
                    <div className="space-y-2">
                      <div className="text-[11px] font-semibold text-[var(--text)]">
                        Choose your language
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
                      <div className="text-[11px] font-semibold text-[var(--text)]">
                        Answer detail
                      </div>
                      <div className="grid grid-cols-3 gap-0.5 rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/70 p-1">
                        {[
                          { label: "Short", value: 2 },
                          { label: "Normal", value: 4 },
                          { label: "Detailed", value: 6 },
                        ].map((opt) => (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() => setTopK(opt.value)}
                            className={`rounded-lg px-1 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                              topK === opt.value
                                ? "bg-[var(--cta-bg)] text-[var(--cta-fg)] shadow-sm"
                                : "text-[var(--text-muted)] hover:text-[var(--text)]"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="skip-pages-input" className="block text-[11px] font-semibold text-[var(--text)]">
                        Skip pages (optional)
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          id="skip-pages-input"
                          type="text"
                          value={skipPages}
                          onChange={(e) => setSkipPages(e.target.value)}
                          placeholder="e.g. 15-19"
                          className="h-8 flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--text)] focus:outline-none"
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
                      <p className="text-[10.5px] text-[var(--text-subtle)]">
                        Leave blank unless you want to skip extra price tables.
                      </p>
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
                          Skip sample price tables (15–19)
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
                          {health?.status === "ok" ? "DocSy is ready" : health ? "Service offline" : "Connecting…"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Lock className="h-3 w-3 shrink-0" />
                        <span>Upload public PDFs only</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Scale className="h-3 w-3 shrink-0" />
                        <span>Helpful guide, not legal advice</span>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {doc && activeTab !== "home" && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setExportOpen((v) => !v);
                    setSettingsOpen(false);
                  }}
                  aria-label="Export document reports"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 px-3 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--border-strong)] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden xl:inline">Export</span>
                </button>
                {exportOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setExportOpen(false)} />
                    <div className="animate-modal absolute right-0 top-11 z-20 w-52 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-solid)] p-1.5 shadow-2xl">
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
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)]/80 pl-1.5 pr-3 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--text)] cursor-pointer"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--cta-bg)] font-display text-[10px] font-bold text-[var(--cta-fg)]">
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
        <ErrorBoundary>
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
              if (sd.is_sample) handleSample("", sd.filename.includes("plan_b") ? "b" : "a");
              else toast.push("Re-upload PDF to view pages", "info", sd.filename);
            }}
          />
        ) : activeTab === "saved" && !doc ? (
          <div className="mx-auto max-w-5xl px-4 pb-12 pt-6 sm:px-6">
            <SavedNotesView
              bookmarks={bookmarks}
              onAddCustom={addCustomBookmark}
              onToggleDone={toggleBookmarkDone}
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
          <TabEmptyStarter
            tab={activeTab === "saved" ? "risk" : activeTab}
            sampleAvailable={health?.sample_available !== false}
            loading={docLoading}
            error={docError}
            savedDocs={isMember ? savedDocs : []}
            onUploadFile={(f) => handleUpload(f, "")}
            onLoadSample={() => handleSample("", "a")}
            onLoadSampleB={() => handleSample("", "b")}
            onCompareSamples={() => {
              setAutoCompareSample(true);
              setActiveTab("compare");
              handleSample("", "a");
            }}
            onLoadSampleAndAsk={(q) => {
              pendingAskRef.current = q;
              setActiveTab("ask");
              handleSample("", "a");
            }}
            onDeleteSaved={handleDeleteSaved}
            onOpenSaved={(sd) => {
              if (sd.is_sample) handleSample("", sd.filename.includes("plan_b") ? "b" : "a");
              else toast.push("Re-upload PDF to view pages", "info", sd.filename);
            }}
          />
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

            {/* Simple interactive summary cards — tap any card to open it */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <button
                type="button"
                onClick={() => setActiveTab("pdf")}
                className="glass-card glass-card-hover p-4 text-left cursor-pointer"
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                  Pages ready
                </div>
                <div className="font-display mt-1 text-2xl font-extrabold text-[var(--text)]">
                  {doc.indexed_pages}
                  <span className="ml-1.5 text-xs font-medium text-[var(--text-subtle)]">
                    of {doc.total_pages}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  Tap to read PDF
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("clauses")}
                className="glass-card glass-card-hover p-4 text-left cursor-pointer"
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                  Sections found
                </div>
                <div className="font-display mt-1 text-2xl font-extrabold text-[var(--text)]">
                  {doc.clause_count}
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  Tap to browse all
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
                  {activeRisk?.ready ? activeRisk.level : "Tap to check risks"}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("ask")}
                className="glass-card glass-card-hover p-4 text-left cursor-pointer"
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                  Questions asked
                </div>
                <div className="font-display mt-1 text-2xl font-extrabold text-[var(--text)]">
                  {nQuestions}
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  {nQuestions > 0 ? `${nCited} backed by PDF proof` : "Tap to ask anything"}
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
                bookmarkedIds={activeBookmarkedIds}
                onToggleBookmark={(cl) => toggleBookmark(doc.doc_id, doc.filename, cl)}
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
                onLanguageChange={setLanguage}
                onJumpToSearch={() => {
                  setClausesMode("lab");
                  setActiveTab("clauses");
                }}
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
                initialMode={clausesMode}
                bookmarkedIds={activeBookmarkedIds}
                onToggleBookmark={(cl) => toggleBookmark(doc.doc_id, doc.filename, cl)}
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
                bookmarkedIds={activeBookmarkedIds}
                onToggleBookmark={(cl) => toggleBookmark(doc.doc_id, doc.filename, cl)}
                onInspect={setDrawer}
                onAsk={handleAskFromAnywhere}
              />
            )}
            {view === "compare" && (
              <CompareView
                docId={doc.doc_id}
                filename={doc.filename}
                autoCompareSample={autoCompareSample}
                onAutoCompareDone={() => setAutoCompareSample(false)}
              />
            )}
            {view === "saved" && (
              <SavedNotesView
                bookmarks={bookmarks}
                onAddCustom={addCustomBookmark}
                onToggleDone={toggleBookmarkDone}
                onUpdateNote={updateBookmarkNote}
                onRemove={removeBookmark}
                onClearAll={clearAllBookmarks}
                onInspect={setDrawer}
                onAsk={handleAskFromAnywhere}
              />
            )}
          </div>
        )}
        </ErrorBoundary>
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

      <AccountModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        onLanguageChange={setLanguage}
      />
    </div>
  );
}
