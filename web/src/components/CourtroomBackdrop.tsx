"use client";

export function CourtroomBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="courtroom-photo-wrap pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Real Supreme Court Court 1 architectural photography color-graded to DocSy obsidian/sapphire/emerald */}
      <img
        src="/images/courtroom-bg.webp"
        alt=""
        className="courtroom-photo h-full w-full object-cover object-[50%_38%]"
        decoding="async"
      />
      {/* Directional contrast scrim so headline, Q&A stage & login card read crisply */}
      <div className="courtroom-scrim absolute inset-0" />
    </div>
  );
}