"use client";

import { useId } from "react";

export function BrandMark({ size = 36 }: { size?: number }) {
  const uid = useId().replace(/:/g, "");
  const checkId = `dsy-chk-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id={checkId} x1="18" y1="22" x2="36" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>

      {/* Clean matte obsidian squircle — timeless monochrome mark */}
      <rect x="2" y="2" width="44" height="44" rx="11" fill="#0F172A" />
      <rect x="2.75" y="2.75" width="42.5" height="42.5" rx="10.25" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />

      {/* Crisp geometric folded-page D */}
      <path
        d="M14.5 13C14.5 11.895 15.395 11 16.5 11H24.2C31.38 11 36.2 15.92 36.2 23.6C36.2 26.2 35.6 28.55 34.48 30.5L29.6 25.6C30.08 24.92 30.32 24.06 30.32 23.15C30.32 19.2 27.95 16.85 23.95 16.85H20.4V31.15H23.15L26.95 35.8C26.05 35.93 25.12 36 24.15 36H16.5C15.395 36 14.5 35.105 14.5 34V13Z"
        fill="#FFFFFF"
      />
      {/* Refined emerald verification slash */}
      <path
        d="M20.2 27.2L25.4 32.4L34.8 21.8"
        stroke={`url(#${checkId})`}
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BrandLogo({
  compact = false,
  showTagline = true,
}: {
  compact?: boolean;
  showTagline?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <BrandMark size={compact ? 30 : 34} />
      {!compact && (
        <div className="leading-none">
          <div className="font-display text-[19px] font-extrabold tracking-[-0.04em] text-[var(--text)]">
            DocSy
          </div>
          {showTagline && (
            <div className="mt-0.5 text-[10px] font-medium tracking-[0.06em] text-[var(--text-subtle)]">
              Document Intelligence
            </div>
          )}
        </div>
      )}
    </div>
  );
}
