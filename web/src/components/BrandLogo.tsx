"use client";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width={compact ? 30 : 34}
        height={compact ? 30 : 34}
        viewBox="0 0 44 44"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="docsy-lg-bg" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#4338CA" />
          </linearGradient>
          <linearGradient id="docsy-lg-chk" x1="18" y1="22" x2="34" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="40" height="40" rx="11" fill="url(#docsy-lg-bg)" />
        <path
          d="M12.5 11.5C12.5 10.67 13.17 10 14 10H24.5L31 16.5V32C31 32.83 30.33 33.5 29.5 33.5H14C13.17 33.5 12.5 32.83 12.5 32V11.5Z"
          fill="#FFFFFF"
          fillOpacity="0.96"
        />
        <path d="M24.5 10L31 16.5H26C25.17 16.5 24.5 15.83 24.5 15V10Z" fill="#C7D2FE" />
        <rect x="16" y="18.5" width="9" height="2" rx="1" fill="#818CF8" />
        <rect x="16" y="22.5" width="11" height="2" rx="1" fill="#C7D2FE" />
        <rect x="16" y="26.5" width="6.5" height="2" rx="1" fill="#F43F5E" fillOpacity="0.85" />
        <circle cx="30" cy="30" r="8.2" fill="#0B0E1A" />
        <circle cx="30" cy="30" r="6.8" fill="url(#docsy-lg-chk)" />
        <path
          d="M26.8 30.1L29 32.3L33.4 27.9"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {!compact && (
        <div className="leading-none">
          <div className="font-display text-lg font-extrabold tracking-tight text-[var(--text)]">
            DocSy
          </div>
          <div className="text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--text-subtle)] mt-0.5">
            Know before you sign
          </div>
        </div>
      )}
    </div>
  );
}
