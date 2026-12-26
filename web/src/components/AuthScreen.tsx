"use client";

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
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
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useAuth } from "./AuthContext";
import { BrandLogo } from "./BrandLogo";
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
      ? "#6366f1"
      : "#10b981";
  return { checks, score, label, color };
}

export function AuthScreen({ initialMode }: { initialMode: "login" | "register" }) {
  const router = useRouter();
  const { login, register, continueAsGuest } = useAuth();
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
      const user =
        mode === "login"
          ? await login(email.trim(), password)
          : await register(name.trim(), email.trim(), password);
      toast.push(
        mode === "login" ? `Welcome back, ${user.name}!` : `Account created for ${user.name}`,
        "success",
        "Your analyzed documents and Q&A history now sync automatically."
      );
      router.push("/");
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
      toast.push("Signed in as Guest Explorer", "info", "Upload any PDF or try the sample policy right away.");
      router.push("/");
    } catch (err) {
      fail(err instanceof Error ? err.message : "Could not start guest session.");
    } finally {
      setGuestLoading(false);
    }
  };

  return (
    <div className="docsy-bg grid min-h-dvh lg:grid-cols-[1.08fr_0.92fr]">
      {/* Left showcase panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-[var(--border)] bg-[var(--bg-elevated)]/65 p-10 backdrop-blur-xl lg:flex xl:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-indigo-500/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-pink-500/15 blur-3xl"
        />

        <div className="relative flex items-center justify-between">
          <Link href="/" className="inline-flex">
            <BrandLogo />
          </Link>
          <span className="rounded-full border border-[var(--border-strong)] bg-[var(--primary-soft)] px-3 py-1 font-mono text-[11px] font-semibold text-[var(--primary)]">
            Hybrid RAG v3.0
          </span>
        </div>

        <div className="relative my-auto max-w-lg py-10">
          <h1 className="font-display hero-gradient-text text-4xl font-extrabold leading-[1.08] xl:text-5xl">
            Read fine print like a senior lawyer — in seconds.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[var(--text-muted)]">
            Sign in to save your analyzed policies, revisit weighted risk reports, and keep every cited answer synced across sessions.
          </p>

          {/* Mini live preview card */}
          <div className="glass-card glow-border animate-float mt-8 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-indigo-500 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                  § 9.A.2
                </span>
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  Health Insurance Policy
                </span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--risk-high-border)] bg-[var(--risk-high-bg)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--risk-high)]">
                Risk 62/100
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text)]">
              Joint replacement carries a{" "}
              <mark className="docsy-hl">24-month waiting period</mark>{" "}
              unless arising directly from an accident.
            </p>
            <div className="mt-3 flex items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--risk-low-border)] bg-[var(--risk-low-bg)] px-2.5 py-0.5 font-semibold text-[var(--risk-low)]">
                <CheckCircle2 className="h-3 w-3" />
                Verified citation
              </span>
              <span className="font-mono text-[var(--text-subtle)]">Cosine 0.66 · RRF #1</span>
            </div>
          </div>

          {/* Benchmark strip */}
          <div className="mt-8 grid grid-cols-3 gap-3">
            {[
              { value: "1.00", label: "hit@5 Hybrid" },
              { value: "0.93", label: "MRR score" },
              { value: "8 / 8", label: "Clean refusals" },
            ].map((b) => (
              <div
                key={b.label}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-center"
              >
                <div className="font-display text-xl font-extrabold text-[var(--text)]">
                  {b.value}
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--text-subtle)]">{b.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative flex items-center justify-between text-xs text-[var(--text-subtle)]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Salted scrypt hashing · HS256 JWT sessions
          </span>
          <span>Free tier · Public PDFs</span>
        </div>
      </aside>

      {/* Right auth form */}
      <main className="relative flex flex-col justify-between p-5 sm:p-8 lg:p-12">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] transition hover:text-[var(--text)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to app
          </Link>
          <div className="flex items-center gap-2">
            <div className="lg:hidden">
              <BrandLogo compact />
            </div>
            <ThemeToggle />
          </div>
        </div>

        <div className="mx-auto my-8 w-full max-w-md animate-fade-up">
          <div className="glass-card glow-border p-6 sm:p-8">
            <div className="text-center">
              <h2 className="font-display text-2xl font-extrabold text-[var(--text)]">
                {mode === "login" ? "Welcome back" : "Create your DocSy account"}
              </h2>
              <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                {mode === "login"
                  ? "Sign in to access your saved documents and risk scans."
                  : "Save unlimited policy analyses, risk scores, and citations."}
              </p>
            </div>

            {/* Mode switcher */}
            <div className="mt-6 grid grid-cols-2 rounded-xl border border-[var(--border)] bg-[var(--surface-hover)] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                  mode === "login"
                    ? "bg-[var(--primary)] text-white shadow-sm"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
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
                className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                  mode === "register"
                    ? "bg-[var(--primary)] text-white shadow-sm"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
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

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === "register" && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]"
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
                      className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] pl-10 pr-3.5 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--primary)] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]"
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
                    className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] pl-10 pr-3.5 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--primary)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 block text-xs font-semibold text-[var(--text-muted)]"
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
                    className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] pl-10 pr-11 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:border-[var(--primary)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] hover:text-[var(--text)] cursor-pointer"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {mode === "register" && password.length > 0 && (
                  <div className="mt-2.5 space-y-1.5">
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
                    <div className="flex flex-wrap gap-x-3 gap-y-1 pt-0.5 text-[10px] text-[var(--text-subtle)]">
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
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-violet-500 to-indigo-600 text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    {mode === "login" ? "Sign in to DocSy" : "Create free account"}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-[var(--text-subtle)]">
              <div className="h-px flex-1 bg-[var(--border)]" />
              <span>or</span>
              <div className="h-px flex-1 bg-[var(--border)]" />
            </div>

            <button
              type="button"
              disabled={loading || guestLoading}
              onClick={handleGuest}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-hover)] text-sm font-semibold text-[var(--text)] transition hover:border-[var(--primary)] hover:bg-[var(--primary-soft)] disabled:opacity-60 cursor-pointer"
            >
              {guestLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4 text-[var(--primary)]" />
              )}
              Continue as Guest (Instant Demo)
            </button>

            <p className="mt-5 text-center text-xs text-[var(--text-muted)]">
              {mode === "login" ? (
                <>
                  New to DocSy?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setError(null);
                    }}
                    className="font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                  >
                    Create an account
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
        </div>

        <p className="text-center text-[11px] text-[var(--text-subtle)]">
          By continuing you acknowledge DocSy provides AI-assisted review, not legal advice. Use public documents only on the free Gemini tier.
        </p>
      </main>
    </div>
  );
}
