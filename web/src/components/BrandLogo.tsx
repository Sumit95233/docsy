"use client";

export function BrandMark({ size = 36 }: { size?: number }) {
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
        <linearGradient id="dsy-shell" x1="4" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E1B4B" />
          <stop offset="55%" stopColor="#0F1123" />
          <stop offset="100%" stopColor="#090A14" />
        </linearGradient>
        <linearGradient id="dsy-rim" x1="4" y1="2" x2="44" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A5B4FC" stopOpacity="0.9" />
          <stop offset="45%" stopColor="#6366F1" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0.6" />
        </linearGradient>
        <linearGradient id="dsy-ribbon-a" x1="12" y1="10" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="55%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
        <linearGradient id="dsy-ribbon-b" x1="18" y1="20" x2="37" y2="35" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5EEAD4" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <radialGradient id="dsy-glow" cx="0.28" cy="0.18" r="0.72">
          <stop offset="0%" stopColor="#818CF8" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Outer precision squircle */}
      <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#dsy-shell)" />
      <rect x="2" y="2" width="44" height="44" rx="13" fill="url(#dsy-glow)" />
      <rect
        x="2.75"
        y="2.75"
        width="42.5"
        height="42.5"
        rx="12.25"
        stroke="url(#dsy-rim)"
        strokeWidth="1.5"
      />

      {/* Geometric 'D' document shield built from clean faceted curves */}
      <path
        d="M14.5 13C14.5 11.895 15.395 11 16.5 11H24.2C31.38 11 36.2 15.92 36.2 23.6C36.2 26.2 35.6 28.55 34.48 30.5L29.6 25.6C30.08 24.92 30.32 24.06 30.32 23.15C30.32 19.2 27.95 16.85 23.95 16.85H20.4V31.15H23.15L26.95 35.8C26.05 35.93 25.12 36 24.15 36H16.5C15.395 36 14.5 35.105 14.5 34V13Z"
        fill="url(#dsy-ribbon-a)"
      />

      {/* Precision diagonal citation fold / corner highlight */}
      <path
        d="M14.5 13C14.5 11.895 15.395 11 16.5 11H23.5L20.4 16.85H14.5V13Z"
        fill="#E0E7FF"
        fillOpacity="0.28"
      />

      {/* Emerald verification slash seamlessly integrated into the 'D' */}
      <path
        d="M20.2 27.2L25.4 32.4L34.8 21.8"
        stroke="url(#dsy-ribbon-b)"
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
            <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-teal-300 bg-clip-text text-transparent">
              Sy
            </span>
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
