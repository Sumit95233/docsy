"use client";

import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  HelpCircle,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "./AuthContext";
import { BrandLogo, BrandMark } from "./BrandLogo";
import { DocScannerShowcase } from "./DocScannerShowcase";
import { ThemeToggle } from "./ThemeToggle";
import { useToast } from "./Toast";

function evaluatePassword(pw: string) {
  const checks = {
    length: pw.length >= 8,
    number: /\d/.test(pw),
    upper: /[A-Z]/.test(pw),
    symbol: /[^A-Za-z0-9]/.test(pw),
  };
  const score = Object.values(checks).filter(Boolean).length;
  const label =
    score <= 1 ? "Weak" : score === 2 ? "Fair" : score === 3 ? "Strong" : "Excellent";
  const color =
    score <= 1
      ? "#f43f5e"
      : score === 2
      ? "#f59e0b"
      : score === 3
      ? "#3b82f6"
      : "#10b981";
  return { checks, score, label, color };
}

export function AuthScreen({
  initialMode = "login",
  embedded = false,
}: {
  initialMode?: "login" | "register";
  embedded?: boolean;
}) {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement>(null);
  const { user, login, register, continueAsGuest } = useAuth();
  const toast = useToast();

  const [mode, setMode] = useState<"login" | "register">(
    embedded ? "login" : initialMode
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const strength = useMemo(() => evaluatePassword(password), [password]);

  useEffect(() => {
    if (!embedded && user) {
      router.replace("/");
    }
  }, [embedded, user, router]);

  const switchMode = (next: "login" | "register") => {
    setMode(next);
    setError(null);
    if (!embedded && typeof window !== "undefined") {
      window.history.replaceState(null, "", next === "login" ? "/login" : "/register");
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = rootRef.current;
    if (!el) return;
    el.style.setProperty("--mx", `${e.clientX}px`);
    el.style.setProperty("--my", `${e.clientY}px`);
  };

  const fail = (msg: string) => {
    setError(msg);
    setShakeKey((k) => k + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || guestLoading) return;
    setError(null);

    if (mode === "register" && name.trim().length < 2) {
      fail("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!email.trim().includes("@")) {
      fail("Please enter a valid email address.");
      return;
    }
    if (password.length < 8 && mode === "register") {
      fail("Password must be at least 8 characters long.");
      return;
    }

    setLoading(true);
    try {
      const signedIn =
        mode === "login"
          ? await login(email.trim(), password, remember)
          : await register(name.trim(), email.trim(), password);
      toast.push(
        mode === "login"
          ? `Welcome back, ${signedIn.name}!`
          : `Welcome to DocSy, ${signedIn.name}!`,
        "success",
        "Your analyzed documents and Q&A history sync automatically."
      );
      if (!embedded) router.replace("/");
    } catch (err) {
      fail(err instanceof Error ? err.message : "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGuest = async () => {
    if (loading || guestLoading) return;
    setError(null);
    setGuestLoading(true);
    try {
      await continueAsGuest();
      toast.push(
        "Signed in as Guest Explorer",
        "info",
        "24-hour demo session active. Try the sample health policy!"
      );
      if (!embedded) router.replace("/");
    } catch (err) {
      fail(err instanceof Error ? err.message : "Could not start guest session.");
    } finally {
      setGuestLoading(false);
    }
  };

  return (
    <div
      ref={rootRef}
      onMouseMove={handleMouseMove}
      className="docsy-bg relative flex min-h-dvh flex-col overflow-x-hidden"
    >
      {/* Atmospheric aurora mesh, masked architectural grid & subtle floating dust */}
      <div className="docsy-grid-mask" aria-hidden="true" />
      <div className="aurora-orb-a" aria-hidden="true" />
      <div className="aurora-orb-b" aria-hidden="true" />
      <div className="aurora-orb-center" aria-hidden="true" />
      <div aria-hidden="true" className="hidden lg:block">
        <span className="dust-dot" style={{ left: "14%", top: "78%", "--dust-dur": "10s", "--dust-delay": "0s" } as React.CSSProperties} />
        <span className="dust-dot dust-dot-emerald" style={{ left: "49%", top: "68%", "--dust-dur": "12s", "--dust-delay": "2s" } as React.CSSProperties} />
        <span className="dust-dot" style={{ left: "54%", top: "36%", "--dust-dur": "9s", "--dust-delay": "4s" } as React.CSSProperties} />
        <span className="dust-dot dust-dot-emerald" style={{ left: "86%", top: "74%", "--dust-dur": "11s", "--dust-delay": "1.5s" } as React.CSSProperties} />
        <span className="dust-dot" style={{ left: "72%", top: "24%", "--dust-dur": "13s", "--dust-delay": "3.2s" } as React.CSSProperties} />
      </div>

      {/* Subtle cursor spotlight */}
      <div className="spotlight-layer" aria-hidden="true" />

      {/* Crisp compact header */}
      <header className="relative z-10 flex shrink-0 items-center justify-between px-5 py-2.5 lg:px-10">
        <div className="flex items-center gap-3">
          <BrandLogo compact={false} />
          <span className="hidden items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--text-muted)] backdrop-blur-md sm:inline-flex">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--emerald)]" />
            Interactive PDF Workspace
          </span>
        </div>
        <ThemeToggle />
      </header>

      {/* Main split showcase + crisp conic-rimmed auth card — fits 728px laptop height cleanly */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-5 py-1.5 lg:px-10">
        <div className="grid w-full items-center gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          {/* Left human-friendly headline + interactive multi-doc Q&A showcase */}
          <section className="hidden flex-col items-start gap-3 lg:flex animate-fade-up">
            <div>
              <h1 className="font-display text-[34px] font-extrabold leading-[1.06] tracking-[-0.035em] text-[var(--text)] xl:text-[40px]">
                Ask your PDF.
                <br />
                <span className="headline-shimmer">Trust every line.</span>
              </h1>
              <p className="mt-2 max-w-[510px] text-[13.5px] leading-relaxed text-[var(--text-muted)]">
                Talk to any lease, loan, policy, or offer letter in English, Hindi, or Hinglish — every answer links right back to its exact page.
              </p>
            </div>

            <DocScannerShowcase />
          </section>

          {/* Right crisp Swiss-glass login panel with subtle rotating sapphire-emerald conic rim */}
          <section className="mx-auto w-full max-w-[396px] animate-fade-up">
            <div className="conic-card">
              <div className="conic-card-inner p-6">
                <div className="flex flex-col items-center text-center">
                  <div className="brand-halo mb-2.5">
                    <BrandMark size={44} />
                  </div>
                  <h2 className="font-display text-[22px] font-extrabold tracking-tight text-[var(--text)]">
                    {mode === "login" ? "Welcome to DocSy" : "Create your account"}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {mode === "login"
                      ? "Sign in to review your documents and risk alerts."
                      : "Save your analyzed PDFs, highlights, and notes."}
                  </p>
                </div>

                {error && (
                  <div
                    key={shakeKey}
                    role="alert"
                    className="animate-shake mt-3.5 flex items-start gap-2 rounded-xl border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] px-3 py-2 text-xs text-[var(--risk-high)]"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                  {mode === "register" && (
                    <div>
                      <label htmlFor="auth-name" className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                        Full name
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)]" />
                        <input
                          id="auth-name"
                          type="text"
                          required
                          autoComplete="name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Sumit Raj"
                          className="auth-input"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label htmlFor="auth-email" className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                      Email address
                    </label>
                    <div className="group relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)] transition-colors group-focus-within:text-[var(--primary)]" />
                      <input
                        id="auth-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.com"
                        className="auth-input"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label htmlFor="auth-password" className="text-xs font-medium text-[var(--text-muted)]">
                        Password
                      </label>
                      {mode === "login" && (
                        <button
                          type="button"
                          onClick={() => setShowForgot(true)}
                          className="text-[11px] font-medium text-[var(--text-subtle)] transition hover:text-[var(--primary)] cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="group relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)] transition-colors group-focus-within:text-[var(--primary)]" />
                      <input
                        id="auth-password"
                        type={showPw ? "text" : "password"}
                        required
                        autoComplete={mode === "login" ? "current-password" : "new-password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={mode === "login" ? "Enter your password" : "Minimum 8 characters"}
                        className="auth-input pr-11"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw((v) => !v)}
                        aria-label={showPw ? "Hide password" : "Show password"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--text-subtle)] hover:text-[var(--text)] cursor-pointer"
                      >
                        {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>

                    {mode === "register" && password.length > 0 && (
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-[var(--text-subtle)]">Password strength</span>
                          <span className="font-semibold" style={{ color: strength.color }}>
                            {strength.label}
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1">
                          {[1, 2, 3, 4].map((idx) => (
                            <div
                              key={idx}
                              className="h-1 rounded-full transition-all duration-300"
                              style={{
                                background:
                                  idx <= strength.score ? strength.color : "var(--border-strong)",
                              }}
                            />
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-x-2.5 text-[10px] text-[var(--text-subtle)]">
                          <span className={strength.checks.length ? "text-[var(--emerald)]" : ""}>
                            {strength.checks.length ? "✓" : "○"} 8+ chars
                          </span>
                          <span className={strength.checks.upper ? "text-[var(--emerald)]" : ""}>
                            {strength.checks.upper ? "✓" : "○"} Uppercase
                          </span>
                          <span className={strength.checks.number ? "text-[var(--emerald)]" : ""}>
                            {strength.checks.number ? "✓" : "○"} Number
                          </span>
                          <span className={strength.checks.symbol ? "text-[var(--emerald)]" : ""}>
                            {strength.checks.symbol ? "✓" : "○"} Symbol
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {mode === "login" && (
                    <label className="flex items-center gap-2 text-xs text-[var(--text-muted)] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(e) => setRemember(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-[var(--border-strong)] accent-blue-600"
                      />
                      Keep me signed in on this device
                    </label>
                  )}

                  <button
                    type="submit"
                    disabled={loading || guestLoading}
                    className="auth-cta-btn group flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold disabled:opacity-60 cursor-pointer"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        {mode === "login" ? "Sign in" : "Create account"}
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </>
                    )}
                  </button>
                </form>

                <div className="my-3.5 flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--text-subtle)]">
                  <div className="h-px flex-1 bg-[var(--border)]" />
                  <span>or</span>
                  <div className="h-px flex-1 bg-[var(--border)]" />
                </div>

                <button
                  type="button"
                  disabled={loading || guestLoading}
                  onClick={handleGuest}
                  className="group flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] transition hover:border-[var(--emerald)] hover:bg-[var(--emerald-soft)] hover:shadow-[0_0_20px_rgba(16,185,129,0.14)] disabled:opacity-60 cursor-pointer"
                >
                  {guestLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-[var(--emerald)] transition-transform group-hover:scale-110" />
                  )}
                  <span>Try Instant Demo (No signup needed)</span>
                  <ArrowRight className="h-3 w-3 -ml-0.5 text-[var(--emerald)] opacity-0 transition-all group-hover:translate-x-0.5 group-hover:opacity-100" />
                </button>
              </div>
            </div>

            <p className="mt-3 text-center text-xs text-[var(--text-muted)]">
              {mode === "login" ? (
                <>
                  Don&apos;t have an account?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("register")}
                    className="font-semibold text-[var(--text)] underline decoration-[var(--emerald)] underline-offset-4 transition hover:text-[var(--emerald)] cursor-pointer"
                  >
                    Sign up
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="font-semibold text-[var(--text)] underline decoration-[var(--emerald)] underline-offset-4 transition hover:text-[var(--emerald)] cursor-pointer"
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          </section>
        </div>
      </main>

      {/* Clean minimal footer */}
      <footer className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] px-5 py-2 text-[11px] text-[var(--text-subtle)] lg:px-10">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--emerald)]" />
          Private &amp; encrypted sessions · Free to try
        </span>
        <span>AI-assisted summary, not legal advice · Public PDFs only</span>
      </footer>

      {showForgot && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setShowForgot(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Password reset help"
            className="animate-modal glass-card relative z-10 w-full max-w-sm p-6 shadow-2xl"
            style={{ background: "var(--surface-solid)" }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--text)]">
                <HelpCircle className="h-4 w-4 text-[var(--primary)]" />
                Reset password
              </div>
              <button
                type="button"
                onClick={() => setShowForgot(false)}
                aria-label="Close"
                className="rounded-lg p-1 text-[var(--text-subtle)] hover:text-[var(--text)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
              DocSy currently stores accounts in a self-hosted SQLite database without outbound email reset yet. You can create a new account anytime or launch a 24-hour Guest Demo immediately.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowForgot(false);
                  switchMode("register");
                }}
                className="auth-cta-btn flex-1 rounded-xl py-2 text-xs font-semibold cursor-pointer"
              >
                Sign up
              </button>
              <button
                type="button"
                onClick={() => setShowForgot(false)}
                className="flex-1 rounded-xl border border-[var(--border-strong)] py-2 text-xs font-semibold text-[var(--text)] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
