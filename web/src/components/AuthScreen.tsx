"use client";

import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Ban,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "./AuthContext";
import { BrandLogo } from "./BrandLogo";
import { ThemeToggle } from "./ThemeToggle";
import { useToast } from "./Toast";

type ShowcaseTab = "citation" | "risk" | "abstain";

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
      ? "#6366f1"
      : "#10b981";
  return { checks, score, label, color };
}

function ShowcasePreview() {
  const [tab, setTab] = useState<ShowcaseTab>("citation");

  return (
    <div className="space-y-3">
      {/* Mini preview tab pills */}
      <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 p-1 backdrop-blur-md">
        {(
          [
            { id: "citation", label: "Citation proof" },
            { id: "risk", label: "Risk gauge" },
            { id: "abstain", label: "Zero guessing" },
          ] as { id: ShowcaseTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
              tab === t.id
                ? "bg-[var(--primary-soft)] text-[var(--primary)] shadow-sm ring-1 ring-indigo-400/30"
                : "text-[var(--text-subtle)] hover:text-[var(--text)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Preview card */}
      <div className="glass-card glow-border min-h-[146px] p-5 transition-all">
        {tab === "citation" && (
          <div className="animate-fade-up">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-indigo-500 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                  § 9.A.2
                </span>
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  Health Insurance Policy · p.5
                </span>
              </div>
              <span className="rounded-full border border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--risk-med)]">
                24-mo wait
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text)]">
              Joint replacement carries a{" "}
              <mark className="docsy-hl">24-month waiting period</mark>{" "}
              unless arising directly from an accidental injury.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2.5 text-[11px]">
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--risk-low-border)] bg-[var(--risk-low-bg)] px-2.5 py-0.5 font-semibold text-[var(--risk-low)]">
                <CheckCircle2 className="h-3 w-3" />
                Verified citation
              </span>
              <span className="font-mono text-[var(--text-subtle)]">Cosine 0.66 · Hybrid RRF #1</span>
            </div>
          </div>
        )}

        {tab === "risk" && (
          <div className="animate-fade-up flex items-center gap-5">
            <div className="relative h-24 w-24 shrink-0">
              <svg viewBox="0 0 100 100" className="h-full w-full -rotate-[225deg]">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="var(--border-strong)"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray="188.5 251.3"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray="117 251.3"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-2xl font-extrabold text-amber-400">62</span>
                <span className="text-[9px] font-semibold uppercase tracking-wider text-[var(--text-subtle)]">
                  / 100
                </span>
              </div>
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="text-xs font-bold text-[var(--text)]">Top red flags detected</div>
              <div className="flex items-center gap-2 rounded-lg border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] px-2.5 py-1.5 text-[11px] text-[var(--text)]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[var(--risk-high)]" />
                <span className="truncate">Room rent capped at 1% SI · [2.1]</span>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] px-2.5 py-1.5 text-[11px] text-[var(--text)]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[var(--risk-med)]" />
                <span className="truncate">48-month PED waiting period · [9.A.1]</span>
              </div>
            </div>
          </div>
        )}

        {tab === "abstain" && (
          <div className="animate-fade-up space-y-2.5">
            <div className="inline-flex rounded-xl bg-indigo-500/18 px-3 py-1.5 text-xs font-medium text-[var(--text)]">
              &ldquo;Is cricket injury covered under this policy?&rdquo;
            </div>
            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--risk-med-border)] bg-[var(--risk-med-bg)] p-3">
              <Ban className="mt-0.5 h-4 w-4 shrink-0 text-[var(--risk-med)]" />
              <div className="text-xs leading-relaxed">
                <div className="font-semibold text-[var(--risk-med)]">
                  Abstained — no supporting evidence
                </div>
                <div className="mt-0.5 text-[var(--text-muted)]">
                  DocSy refuses to guess when retrieved clauses lack proof (8 / 8 clean refusals).
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function AuthScreen({
  initialMode,
  embedded = false,
}: {
  initialMode: "login" | "register";
  embedded?: boolean;
}) {
  const router = useRouter();
  const { user, login, register, continueAsGuest } = useAuth();
  const toast = useToast();

  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const strength = useMemo(() => evaluatePassword(password), [password]);

  // Keep standalone /login and /register redirected once authenticated
  useEffect(() => {
    if (!embedded && user) {
      router.replace("/");
    }
  }, [embedded, user, router]);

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
          ? await login(email.trim(), password)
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
    <div className="docsy-bg relative flex min-h-dvh flex-col overflow-x-hidden lg:h-dvh lg:overflow-hidden">
      {/* Unified ambient aurora orbs flowing across full viewport (no harsh center seam) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-32 -top-32 h-[480px] w-[480px] rounded-full bg-indigo-500/22 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-36 right-[-8%] h-[440px] w-[440px] rounded-full bg-violet-500/16 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-[42%] top-[38%] h-[320px] w-[320px] rounded-full bg-teal-400/8 blur-[120px]"
      />

      {/* Top minimal chrome (NO "Back to app" link) */}
      <header className="relative z-10 flex shrink-0 items-center justify-between px-6 py-4 lg:px-12">
        <div className="flex items-center gap-3">
          <BrandLogo />
          <span className="hidden items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[10px] font-semibold text-[var(--text-muted)] backdrop-blur-md sm:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Hybrid RAG v3.0
          </span>
        </div>
        <ThemeToggle />
      </header>

      {/* Main centered split canvas fitting effortlessly inside 100dvh */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-6 pb-4 lg:px-10">
        <div className="grid w-full items-center gap-10 lg:grid-cols-[1.12fr_0.88fr] lg:gap-14">
          {/* Left editorial showcase */}
          <section className="hidden flex-col gap-6 lg:flex animate-fade-up">
            <div>
              <h1 className="font-display hero-gradient-text text-4xl font-extrabold leading-[1.06] xl:text-[52px]">
                Every clause verified.
                <br />
                Zero guesswork.
              </h1>
              <p className="mt-3.5 max-w-lg text-[15px] leading-relaxed text-[var(--text-muted)]">
                Sign in to DocSy to scan insurance policies, rental leases, and loan terms — with exact page-level PDF proof behind every answer.
              </p>
            </div>

            <ShowcasePreview />

            {/* Clean horizontal metric bar */}
            <div className="flex items-center gap-6 border-t border-[var(--border)] pt-5">
              {[
                { value: "1.00", label: "hit@5 Hybrid" },
                { value: "0.93", label: "MRR score" },
                { value: "8 / 8", label: "Clean refusals" },
                { value: "0 / 38", label: "False refusals" },
              ].map((stat, idx) => (
                <div
                  key={stat.label}
                  className={idx > 0 ? "border-l border-[var(--border)] pl-6" : ""}
                >
                  <div className="font-display text-xl font-extrabold text-[var(--text)]">
                    {stat.value}
                  </div>
                  <div className="text-[11px] text-[var(--text-subtle)]">{stat.label}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Right auth card */}
          <section className="mx-auto w-full max-w-[430px] animate-fade-up">
            <div className="glass-card glow-border p-6 sm:p-8">
              <div className="text-center">
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-[var(--text)]">
                  {mode === "login" ? "Welcome back" : "Create your account"}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)] sm:text-[13px]">
                  {mode === "login"
                    ? "Sign in to enter your DocSy workspace."
                    : "Start analyzing contracts with verified citations."}
                </p>
              </div>

              {/* Elevated segmented pill switcher */}
              <div className="mt-5 grid grid-cols-2 rounded-xl border border-[var(--border)] bg-[var(--surface-hover)]/80 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError(null);
                  }}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${
                    mode === "login"
                      ? "bg-[var(--bg-elevated)] text-[var(--text)] shadow-sm ring-1 ring-[var(--border-strong)]"
                      : "text-[var(--text-subtle)] hover:text-[var(--text)]"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setError(null);
                  }}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${
                    mode === "register"
                      ? "bg-[var(--bg-elevated)] text-[var(--text)] shadow-sm ring-1 ring-[var(--border-strong)]"
                      : "text-[var(--text-subtle)] hover:text-[var(--text)]"
                  }`}
                >
                  Create account
                </button>
              </div>

              {error && (
                <div
                  key={shakeKey}
                  role="alert"
                  className="animate-shake mt-4 flex items-start gap-2 rounded-xl border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] px-3.5 py-2.5 text-xs text-[var(--risk-high)]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
                {mode === "register" && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]"
                    >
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
                  <label
                    htmlFor="auth-email"
                    className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]"
                  >
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)]" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="auth-input"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="mb-1.5 block text-xs font-medium text-[var(--text-muted)]"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)]" />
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
                    <div className="mt-2 space-y-1.5">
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
                            className="h-1.5 rounded-full transition-all duration-300"
                            style={{
                              background:
                                idx <= strength.score ? strength.color : "var(--border-strong)",
                            }}
                          />
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-[var(--text-subtle)]">
                        <span className={strength.checks.length ? "text-[var(--risk-low)]" : ""}>
                          {strength.checks.length ? "✓" : "○"} 8+ chars
                        </span>
                        <span className={strength.checks.upper ? "text-[var(--risk-low)]" : ""}>
                          {strength.checks.upper ? "✓" : "○"} Uppercase
                        </span>
                        <span className={strength.checks.number ? "text-[var(--risk-low)]" : ""}>
                          {strength.checks.number ? "✓" : "○"} Number
                        </span>
                        <span className={strength.checks.symbol ? "text-[var(--risk-low)]" : ""}>
                          {strength.checks.symbol ? "✓" : "○"} Symbol
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading || guestLoading}
                  className="auth-primary-btn mt-1 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold text-white disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      {mode === "login" ? "Sign in" : "Create account"}
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="my-4 flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--text-subtle)]">
                <div className="h-px flex-1 bg-[var(--border)]" />
                <span>or</span>
                <div className="h-px flex-1 bg-[var(--border)]" />
              </div>

              <button
                type="button"
                disabled={loading || guestLoading}
                onClick={handleGuest}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-hover)]/70 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--primary)] hover:bg-[var(--primary-soft)] disabled:opacity-60 cursor-pointer"
              >
                {guestLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
                )}
                Continue with Guest Session (24h)
              </button>

              <p className="mt-4 text-center text-xs text-[var(--text-muted)]">
                {mode === "login" ? (
                  <>
                    Don&apos;t have an account?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setMode("register");
                        setError(null);
                      }}
                      className="font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                    >
                      Sign up
                    </button>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setMode("login");
                        setError(null);
                      }}
                      className="font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                    >
                      Sign in
                    </button>
                  </>
                )}
              </p>
            </div>
          </section>
        </div>
      </main>

      {/* Bottom bar cleanly visible inside 100dvh */}
      <footer className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[var(--border)]/70 px-6 py-3 text-[11px] text-[var(--text-subtle)] lg:px-12">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
          Protected with salted scrypt &amp; HS256 JWT sessions
        </span>
        <span>AI-assisted review, not legal advice · Public PDFs only</span>
      </footer>
    </div>
  );
}
