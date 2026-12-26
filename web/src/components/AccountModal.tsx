"use client";

import {
  CheckCircle2,
  FileText,
  KeyRound,
  Loader2,
  LogOut,
  MessageSquare,
  Shield,
  Sparkles,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { changePassword, updateProfile } from "@/lib/api";
import type { Language } from "@/lib/types";
import { useAuth } from "./AuthContext";
import { useToast } from "./Toast";

export function AccountModal({
  open,
  onClose,
  onLanguageChange,
}: {
  open: boolean;
  onClose: () => void;
  onLanguageChange: (lang: Language) => void;
}) {
  const { user, token, logout, setUser, refreshUser } = useAuth();
  const toast = useToast();

  const [tab, setTab] = useState<"profile" | "security">("profile");
  const [name, setName] = useState("");
  const [lang, setLang] = useState<Language>("English");
  const [saving, setSaving] = useState(false);

  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    if (open && user) {
      setName(user.name);
      setLang(user.preferred_language || "English");
      setCurPw("");
      setNewPw("");
      refreshUser();
    }
  }, [open, user, refreshUser]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !user) return null;

  const isGuest = user.role === "guest";
  const initials = user.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "U";

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || isGuest || saving) return;
    setSaving(true);
    try {
      const updated = await updateProfile(token, { name: name.trim(), preferred_language: lang });
      setUser(updated);
      onLanguageChange(updated.preferred_language);
      toast.push("Profile updated", "success");
    } catch (err) {
      toast.push("Update failed", "error", err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handlePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || isGuest || pwSaving) return;
    setPwSaving(true);
    try {
      await changePassword(token, curPw, newPw);
      setCurPw("");
      setNewPw("");
      toast.push("Password updated", "success");
    } catch (err) {
      toast.push("Password change failed", "error", err instanceof Error ? err.message : undefined);
    } finally {
      setPwSaving(false);
    }
  };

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
        aria-label="Account and settings"
        className="animate-modal glass-card relative z-10 w-full max-w-lg overflow-hidden shadow-2xl"
        style={{ background: "var(--surface-solid)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--cta-bg)] font-display text-sm font-bold text-[var(--cta-fg)]">
              {initials}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display text-base font-bold text-[var(--text)]">
                  {user.name}
                </h3>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                    isGuest
                      ? "border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] text-[var(--risk-med)]"
                      : "border-[var(--risk-low-border)] bg-[var(--risk-low-bg)] text-[var(--risk-low)]"
                  }`}
                >
                  {isGuest ? "Guest" : "Member"}
                </span>
              </div>
              <p className="text-xs text-[var(--text-subtle)]">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="rounded-lg p-1.5 text-[var(--text-subtle)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-[var(--border)] px-6 py-2">
          <button
            type="button"
            onClick={() => setTab("profile")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              tab === "profile"
                ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <User className="h-3.5 w-3.5" />
            Profile
          </button>
          <button
            type="button"
            onClick={() => setTab("security")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              tab === "security"
                ? "bg-[var(--primary-soft)] text-[var(--primary)]"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            Security
          </button>
        </div>

        <div className="p-6">
          {tab === "profile" ? (
            <div className="space-y-5">
              {/* Stats */}
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { label: "Documents", value: user.stats?.documents_analyzed ?? 0, icon: FileText },
                  { label: "Risk scans", value: user.stats?.risk_scans ?? 0, icon: CheckCircle2 },
                  { label: "Saved Q&A", value: user.stats?.questions_saved ?? 0, icon: MessageSquare },
                ].map((s) => {
                  const Icon = s.icon;
                  return (
                    <div
                      key={s.label}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/50 p-3 text-center"
                    >
                      <Icon className="mx-auto h-4 w-4 text-[var(--primary)]" />
                      <div className="font-display mt-1 text-xl font-extrabold text-[var(--text)]">
                        {s.value}
                      </div>
                      <div className="text-[10px] text-[var(--text-subtle)]">{s.label}</div>
                    </div>
                  );
                })}
              </div>

              {isGuest ? (
                <div className="rounded-2xl border border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] p-4 text-xs leading-relaxed text-[var(--text)]">
                  <div className="flex items-center gap-1.5 font-semibold text-[var(--risk-med)]">
                    <Sparkles className="h-3.5 w-3.5" />
                    You are using a temporary Guest session
                  </div>
                  <p className="mt-1 text-[var(--text-muted)]">
                    Create a free account to persist your analyzed documents, risk scores, and chat transcripts across visits.
                  </p>
                  <Link
                    href="/register"
                    onClick={onClose}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[var(--cta-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--cta-fg)] transition hover:opacity-90"
                  >
                    Upgrade to free account
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleSaveProfile} className="space-y-3.5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                      Display name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                      Default answer language
                    </label>
                    <div className="grid grid-cols-3 rounded-xl border border-[var(--border)] bg-[var(--surface-hover)] p-0.5">
                      {(["English", "Hindi", "Hinglish"] as Language[]).map((l) => (
                        <button
                          key={l}
                          type="button"
                          onClick={() => setLang(l)}
                          className={`rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${
                            lang === l ? "bg-[var(--cta-bg)] text-[var(--cta-fg)]" : "text-[var(--text-muted)]"
                          }`}
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--cta-bg)] text-sm font-semibold text-[var(--cta-fg)] transition hover:opacity-90 disabled:opacity-60 cursor-pointer"
                  >
                    {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                    Save changes
                  </button>
                </form>
              )}
            </div>
          ) : isGuest ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-hover)]/45 p-5 text-center text-xs text-[var(--text-muted)]">
              <KeyRound className="mx-auto mb-2 h-6 w-6 text-[var(--text-subtle)]" />
              Guest accounts are passwordless temporary sessions. Create a free account to configure a password.
            </div>
          ) : (
            <form onSubmit={handlePassword} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                  Current password
                </label>
                <input
                  type="password"
                  required
                  value={curPw}
                  onChange={(e) => setCurPw(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                  New password (min 8 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] px-3 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={pwSaving}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[var(--cta-bg)] text-sm font-semibold text-[var(--cta-fg)] transition hover:opacity-90 disabled:opacity-60 cursor-pointer"
              >
                {pwSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                Update password
              </button>
            </form>
          )}

          <div className="mt-5 flex items-center justify-between border-t border-[var(--border)] pt-4">
            <span className="text-[11px] text-[var(--text-subtle)]">
              Protected by scrypt + HS256 JWT
            </span>
            <button
              type="button"
              onClick={() => {
                logout();
                onClose();
                toast.push("Signed out", "info");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--risk-high)] hover:brightness-110 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
