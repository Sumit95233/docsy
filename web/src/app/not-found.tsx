import Link from "next/link";
import { ArrowLeft, FileQuestion, LogIn } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

export default function NotFound() {
  return (
    <div className="docsy-bg flex min-h-dvh flex-col items-center justify-center px-6 py-16">
      <div className="glass-card w-full max-w-md p-8 text-center animate-fade-up">
        <div className="mb-6 flex justify-center">
          <BrandLogo />
        </div>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--primary-soft)] text-[var(--primary)]">
          <FileQuestion className="h-7 w-7" />
        </div>
        <div className="mt-4 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[var(--primary)]">
          Error 404
        </div>
        <h1 className="font-display mt-2 text-2xl font-extrabold text-[var(--text)]">
          Clause not found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
          We scanned the whole index and abstained rather than guessing this page. Let&apos;s get you back to DocSy.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#e0b464] to-[#c8963e] px-5 py-2.5 text-sm font-semibold text-[#09090b] shadow-lg shadow-amber-500/20 transition hover:brightness-110"
          >
            <LogIn className="h-4 w-4" />
            Sign in to DocSy
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-5 py-2.5 text-sm font-semibold text-[var(--text)] transition hover:bg-[var(--surface-hover)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
