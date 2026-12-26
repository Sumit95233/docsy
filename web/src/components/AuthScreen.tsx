"use client";

import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  FileLock2,
  HelpCircle,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
  X,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "./AuthContext";
import { BrandLogo, BrandMark } from "./BrandLogo";
import { CourtroomBackdrop } from "./CourtroomBackdrop";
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
      ? "#e11d48"
      : score === 2
      ? "#d97706"
      : score === 3
      ? "#0f172a"
      : "#059669";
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
  const { user, login, register } = useAuth();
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
    if (loading) return;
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

  const handleCardMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--cx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--cy", `${e.clientY - rect.top}px`);
  };

  return (
    <div
      ref={rootRef}
      onMouseMove={handleMouseMove}
      className="docsy-bg relative flex min-h-dvh flex-col overflow-x-hidden"
    >
      <CourtroomBackdrop />

      {/* Crisp minimal header */}
      <header className="anim-header relative z-10 flex shrink-0 items-center justify-between px-6 py-4 lg:px-12">
        <div className="transition-transform duration-200 hover:scale-[1.02]">
          <BrandLogo compact={false} />
        </div>
        <ThemeToggle />
      </header>

      {/* Editorial split layout — staggered entrance, calm precision */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-6 py-2 lg:px-12">
        <div className="grid w-full items-center gap-10 lg:grid-cols-[1.12fr_0.88fr] lg:gap-16">
          {/* Left clear editorial copy + crisp interactive product preview */}
          <section className="hidden flex-col items-start gap-5 lg:flex">
            <div>
              <h1 className="font-display text-[38px] font-extrabold leading-[1.06] tracking-[-0.036em] text-[var(--text)] xl:text-[44px]">
                <span className="anim-rise-1 block">Ask your PDF.</span>
                <span className="anim-rise-2 block text-[var(--text-muted)]">Trust every line.</span>
              </h1>
              <p className="anim-rise-3 mt-3 max-w-[490px] text-[14.5px] leading-relaxed text-[var(--text-muted)]">
                Upload any lease, loan, policy, or offer letter. Ask questions in English, Hindi, or Hinglish — every answer cites the exact page.
              </p>
            </div>

            <div className="anim-rise-4 w-full">
              <DocScannerShowcase />
            </div>
          </section>

          {/* Right clean elevated Sign in card with tactile cursor glaze */}
          <section className="anim-card-in mx-auto w-full max-w-[400px]">
            <div
              onMouseMove={handleCardMove}
              className="auth-surface-card card-glaze p-7 sm:p-8"
            >
              <div className="relative z-10 flex flex-col items-center text-center">
                <div className="mb-3.5 transition-transform duration-300 hover:scale-105">
                  <BrandMark size={42} />
                </div>
                <h2 key={`${mode}-h`} className="stage-in font-display text-[22px] font-bold tracking-tight text-[var(--text)]">
                  {mode === "login" ? "Sign in to DocSy" : "Create your account"}
                </h2>
                <p key={`${mode}-p`} className="stage-in mt-1 text-[13px] text-[var(--text-muted)]">
                  {mode === "login"
                    ? "Enter your details to open your workspace."
                    : "Save analyzed PDFs, highlights, and notes."}
                </p>
              </div>

                {error && (
                  <div
                    key={shakeKey}
                    role="alert"
                    className="animate-shake mt-4 flex items-start gap-2 rounded-xl border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] px-3 py-2 text-xs text-[var(--risk-high)]"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <form key={`${mode}-form`} onSubmit={handleSubmit} className="stage-in relative z-10 mt-6 space-y-4">
                  {mode === "register" && (
                    <div>
                      <label htmlFor="auth-name" className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]">
                        Full name
                      </label>
                      <div className="group relative">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)] transition-colors group-focus-within:text-[var(--primary)]" />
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
                        style={{ accentColor: "var(--cta-bg)" }}
                        className="h-3.5 w-3.5 rounded border-[var(--border-strong)]"
                      />
                      Keep me signed in on this device
                    </label>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="auth-cta-btn group mt-1 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold disabled:opacity-60 cursor-pointer"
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

                {/* Quiet minimal trust strip */}
                <div className="relative z-10 mt-6 flex items-center justify-center gap-4 border-t border-[var(--border)] pt-4 text-[11px] font-medium text-[var(--text-subtle)]">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-[var(--emerald)]" />
                    Encrypted
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Zap className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    Synced
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <FileLock2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    Private PDFs
                  </span>
                </div>
            </div>

            <p className="mt-4 text-center text-xs text-[var(--text-muted)]">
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
      <footer className="anim-footer relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] px-6 py-2.5 text-[11px] text-[var(--text-subtle)] lg:px-12">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--emerald)]" />
          Private &amp; encrypted sessions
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
              DocSy currently stores accounts in a self-hosted database without email reset links yet. You can create a new account anytime in seconds.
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
