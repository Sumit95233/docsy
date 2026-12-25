"use client";

import { useMemo } from "react";

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function HighlightText({
  text,
  words,
  className = "",
}: {
  text: string;
  words: string[];
  className?: string;
}) {
  const parts = useMemo(() => {
    const clean = Array.from(
      new Set(words.map((w) => w.trim()).filter((w) => w.length >= 2))
    ).sort((a, b) => b.length - a.length);
    if (!clean.length) return [{ value: text, hit: false }];

    const re = new RegExp(`(${clean.map(escapeRegex).join("|")})`, "gi");
    const chunks: { value: string; hit: boolean }[] = [];
    let last = 0;
    for (const m of text.matchAll(re)) {
      const idx = m.index ?? 0;
      if (idx > last) chunks.push({ value: text.slice(last, idx), hit: false });
      chunks.push({ value: m[0], hit: true });
      last = idx + m[0].length;
    }
    if (last < text.length) chunks.push({ value: text.slice(last), hit: false });
    return chunks;
  }, [text, words]);

  return (
    <span className={`whitespace-pre-wrap ${className}`}>
      {parts.map((p, i) =>
        p.hit ? (
          <mark key={i} className="docsy-hl">
            {p.value}
          </mark>
        ) : (
          <span key={i}>{p.value}</span>
        )
      )}
    </span>
  );
}
