"use client";

import { useId } from "react";

export function BrandMark({ size = 36 }: { size?: number }) {
  const uid = useId().replace(/:/g, "");
  const shellId = `dsy-shell-${uid}`;
  const rimId = `dsy-rim-${uid}`;
  const prismId = `dsy-prism-${uid}`;
  const checkId = `dsy-check-${uid}`;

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
        <linearGradient id={shellId} x1="4" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1D1B18" />
          <stop offset="55%" stopColor="#111114" />
          <stop offset="100%" stopColor="#09090B" />
        </linearGradient>
        <linearGradient id={rimId} x1="4" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F3D9A4" stopOpacity="0.82" />
          <stop offset="52%" stopColor="#C8963E" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id={prismId} x1="12" y1="10" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F6E1B4" />
          <stop offset="55%" stopColor="#E0B464" />
          <stop offset="100%" stopColor="#B8842E" />
        </linearGradient>
        <linearGradient id={checkId} x1="19" y1="22" x2="36" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="44" height="44" rx="12" fill={`url(#${shellId})`} />
      <rect
        x="2.75"
        y="2.75"
        width="42.5"
        height="42.5"
        rx="11.25"
        stroke={`url(#${rimId})`}
        strokeWidth="1.4"
      />

      {/* Precision folded-corner geometric D emblem */}
      <path
        d="M14.5 13C14.5 11.895 15.395 11 16.5 11H24.2C31.38 11 36.2 15.92 36.2 23.6C36.2 26.2 35.6 28.55 34.48 30.5L29.6 25.6C30.08 24.92 30.32 24.06 30.32 23.15C30.32 19.2 27.95 16.85 23.95 16.85H20.4V31.15H23.15L26.95 35.8C26.05 35.93 25.12 36 24.15 36H16.5C15.395 36 14.5 35.105 14.5 34V13Z"
        fill={`url(#${prismId})`}
      />
      {/* Subtle dark ink corner notch */}
      <rect x="14.5" y="11" width="5.9" height="5.85" rx="1.4" fill="#FAF6EE" fillOpacity="0.92" />

      {/* Emerald verification check slash */}
      <path
        d="M20.2 27.2L25.4 32.4L34.8 21.8"
        stroke={`url(#${checkId})`}
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="34.8" cy="21.8" r="1.9" fill="#ECFDF5" />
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
      <BrandMark size={compact ? 32 : 38} />
      {!compact && (
        <div className="leading-none">
          <div className="font-display text-[20px] font-extrabold tracking-[-0.04em]">
            <span className="text-[var(--text)]">Doc</span>
            <span className="text-[var(--primary)]">Sy</span>
          </div>
          {showTagline && (
            <div className="mt-1 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-[var(--text-subtle)]">
              Document Intelligence
            </div>
          )}
        </div>
      )}
    </div>
  );
}
