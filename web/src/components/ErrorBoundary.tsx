"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: "" };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || "Something went wrong." };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[DocSy UI error]", error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-lg items-center justify-center px-4 py-12">
        <div className="glass-card w-full p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--risk-high-bg)] text-[var(--risk-high)]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="font-display mt-4 text-lg font-bold text-[var(--text)]">
            This view hit a snag
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
            {this.state.message}
          </p>
          <div className="mt-5 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: "" })}
              className="auth-cta-btn inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Try again
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex h-9 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--text)] cursor-pointer"
            >
              Reload app
            </button>
          </div>
        </div>
      </div>
    );
  }
}
