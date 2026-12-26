"use client";

import {
  Bookmark,
  BookOpen,
  FileText,
  Flag,
  GitCompareArrows,
  Globe,
  Home,
  Keyboard,
  LogIn,
  MessageSquare,
  Moon,
  Radar,
  Search,
  Sparkles,
  Upload,
  User,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ClauseItem, DrawerTarget, Language, ViewId } from "@/lib/types";

interface CmdAction {
  id: string;
  label: string;
  group: string;
  icon: typeof Flag;
  shortcut?: string;
  run: () => void;
}

export function CommandPalette({
  open,
  hasDoc,
  isSignedIn,
  clauses,
  onClose,
  onSelectHome,
  onSelectView,
  onUploadPdf,
  onLoadSample,
  onRunRisk,
  onSetLanguage,
  onToggleTheme,
  onInspectClause,
  onOpenAccount,
  onOpenShortcuts,
}: {
  open: boolean;
  hasDoc: boolean;
  isSignedIn: boolean;
  clauses: ClauseItem[];
  onClose: () => void;
  onSelectHome: () => void;
  onSelectView: (v: ViewId) => void;
  onUploadPdf: () => void;
  onLoadSample: () => void;
  onRunRisk: () => void;
  onSetLanguage: (lang: Language) => void;
  onToggleTheme: () => void;
  onInspectClause: (target: DrawerTarget) => void;
  onOpenAccount: () => void;
  onOpenShortcuts: () => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const actions = useMemo<CmdAction[]>(() => {
    const list: CmdAction[] = [
      { id: "v-home", label: "Go to Home", group: "Navigate", icon: Home, shortcut: "0", run: onSelectHome },
      { id: "v-risk", label: "Go to Risk Report", group: "Navigate", icon: Flag, shortcut: "1", run: () => onSelectView("risk") },
      { id: "v-ask", label: "Go to Ask DocSy", group: "Navigate", icon: MessageSquare, shortcut: "2", run: () => onSelectView("ask") },
      { id: "v-clauses", label: "Go to Clauses Explorer", group: "Navigate", icon: FileText, shortcut: "3", run: () => onSelectView("clauses") },
      { id: "v-pdf", label: "Go to PDF Viewer", group: "Navigate", icon: BookOpen, shortcut: "4", run: () => onSelectView("pdf") },
      { id: "v-compare", label: "Compare Two PDFs", group: "Navigate", icon: GitCompareArrows, shortcut: "5", run: () => onSelectView("compare") },
      { id: "v-saved", label: "Open Saved Bookmarks & Notes", group: "Navigate", icon: Bookmark, shortcut: "6", run: () => onSelectView("saved") },
      { id: "a-upload", label: "Upload a PDF document", group: "Actions", icon: Upload, shortcut: "U", run: onUploadPdf },
      { id: "a-sample", label: "Load sample health insurance policy", group: "Actions", icon: Sparkles, run: onLoadSample },
    ];
    if (hasDoc) {
      list.push({
        id: "a-scan",
        label: "Run AI Risk Scan",
        group: "Actions",
        icon: Radar,
        run: () => {
          onSelectView("risk");
          onRunRisk();
        },
      });
    }
    list.push(
      { id: "l-en", label: "Answer language: English", group: "Preferences", icon: Globe, run: () => onSetLanguage("English") },
      { id: "l-hi", label: "Answer language: Hindi", group: "Preferences", icon: Globe, run: () => onSetLanguage("Hindi") },
      { id: "l-hg", label: "Answer language: Hinglish", group: "Preferences", icon: Globe, run: () => onSetLanguage("Hinglish") },
      { id: "a-theme", label: "Toggle light / dark theme", group: "Preferences", icon: Moon, run: onToggleTheme },
      { id: "a-keys", label: "View keyboard shortcuts", group: "Preferences", icon: Keyboard, shortcut: "?", run: onOpenShortcuts },
      isSignedIn
        ? { id: "a-acct", label: "Open account & settings", group: "Account", icon: User, run: onOpenAccount }
        : { id: "a-login", label: "Sign in or create account", group: "Account", icon: LogIn, run: () => router.push("/login") }
    );
    return list;
  }, [
    hasDoc,
    isSignedIn,
    onLoadSample,
    onOpenAccount,
    onOpenShortcuts,
    onRunRisk,
    onSelectHome,
    onSelectView,
    onSetLanguage,
    onToggleTheme,
    onUploadPdf,
    router,
  ]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedActions = actions.filter(
      (a) => !q || a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q)
    );
    const clauseHits =
      hasDoc && q.length >= 2
        ? clauses
            .filter((c) => `${c.label} ${c.heading || ""} ${c.text}`.toLowerCase().includes(q))
            .slice(0, 6)
            .map<CmdAction>((c) => ({
              id: `cl-${c.chunk_id}`,
              label: `[${c.label}] ${c.heading || c.text.slice(0, 60)}`,
              group: `Clauses · p.${c.page_start}`,
              icon: FileText,
              run: () => onInspectClause({ clause: c, highlightWords: [q] }),
            }))
        : [];
    return [...matchedActions, ...clauseHits];
  }, [actions, clauses, hasDoc, onInspectClause, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIdx((i) => Math.min(results.length - 1, i + 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === "Enter" && results[activeIdx]) {
        e.preventDefault();
        results[activeIdx].run();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, results, activeIdx, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[12vh]">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="animate-modal glass-card relative z-10 w-full max-w-xl overflow-hidden shadow-2xl"
        style={{ background: "var(--surface-solid)" }}
      >
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-[var(--primary)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              hasDoc
                ? "Jump to a view, action, or search any clause…"
                : "Search commands or load the sample policy…"
            }
            className="flex-1 bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="rounded-lg p-1 text-[var(--text-subtle)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-subtle)]">
              No matching commands or clauses.
            </div>
          ) : (
            results.map((item, idx) => {
              const Icon = item.icon;
              const selected = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition cursor-pointer ${
                    selected
                      ? "bg-[var(--primary-soft)] text-[var(--text)]"
                      : "text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Icon className={`h-4 w-4 shrink-0 ${selected ? "text-[var(--primary)]" : ""}`} />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-[var(--text)]">
                        {item.label}
                      </div>
                      <div className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-subtle)]">
                        {item.group}
                      </div>
                    </div>
                  </div>
                  {item.shortcut && <span className="kbd">{item.shortcut}</span>}
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--surface-hover)]/40 px-4 py-2 text-[10px] text-[var(--text-subtle)]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <span className="kbd">↑</span>
              <span className="kbd">↓</span> navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="kbd">↵</span> run
            </span>
          </div>
          <span className="inline-flex items-center gap-1">
            <span className="kbd">esc</span> close
          </span>
        </div>
      </div>
    </div>
  );
}
