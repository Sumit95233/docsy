"use client";

import { Keyboard, X } from "lucide-react";
import { useEffect } from "react";

const SHORTCUTS = [
  { keys: ["⌘", "K"], desc: "Open Command Palette (search actions & clauses)" },
  { keys: ["U"], desc: "Upload a PDF document" },
  { keys: ["0"], desc: "Go to Home launchpad" },
  { keys: ["1"], desc: "Switch to Risk Report" },
  { keys: ["2"], desc: "Switch to Ask DocSy chat" },
  { keys: ["3"], desc: "Switch to Clauses Explorer" },
  { keys: ["4"], desc: "Switch to PDF Viewer" },
  { keys: ["5"], desc: "Compare two PDFs side-by-side" },
  { keys: ["6"], desc: "Open Saved Bookmarks & Notes" },
  { keys: ["?"], desc: "Show keyboard shortcuts" },
  { keys: ["Esc"], desc: "Close active drawer, menu, or modal" },
];

export function ShortcutsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts"
        className="animate-modal glass-card relative z-10 w-full max-w-md p-6 shadow-2xl"
        style={{ background: "var(--surface-solid)" }}
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
              <Keyboard className="h-4 w-4" />
            </div>
            <h3 className="font-display text-base font-bold text-[var(--text)]">
              Keyboard shortcuts
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="rounded-lg p-1 text-[var(--text-subtle)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          {SHORTCUTS.map((s) => (
            <div
              key={s.desc}
              className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/40 px-3.5 py-2.5"
            >
              <span className="text-xs text-[var(--text-muted)]">{s.desc}</span>
              <div className="flex shrink-0 items-center gap-1">
                {s.keys.map((k) => (
                  <span key={k} className="kbd">
                    {k}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-center text-[11px] text-[var(--text-subtle)]">
          Tip: On Windows &amp; Linux use <span className="kbd">Ctrl</span> + <span className="kbd">K</span>
        </p>
      </div>
    </div>
  );
}
