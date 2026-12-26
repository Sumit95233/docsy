"use client";

export function CourtroomBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Clean warm drafting-paper dot matrix that softly fades toward viewport edges */}
      <div className="paper-dot-matrix absolute inset-0" />

      {/* Warm luxury obsidian-to-champagne ambient light (zero gloomy blue-green haze) */}
      <div className="ambient-glow-primary" />
      <div className="ambient-glow-secondary" />
      <div className="ambient-glow-center" />

      {/* Subtle architectural floating contract page wireframes tucked into calm corners */}
      <div className="hidden lg:block">
        {/* Top-right faint contract page behind login card edge */}
        <div className="doc-wireframe doc-wireframe-a">
          <div className="doc-wf-head">
            <span className="doc-wf-tag" />
            <span className="doc-wf-meta" />
          </div>
          <div className="doc-wf-line w-[88%]" />
          <div className="doc-wf-line w-[72%]" />
          <div className="doc-wf-hl w-[92%]" />
          <div className="doc-wf-line w-[80%]" />
          <div className="doc-wf-line w-[64%]" />
          <div className="doc-wf-line w-[85%]" />
          <div className="doc-wf-check" />
        </div>

        {/* Bottom-left calm geometric folio outline */}
        <div className="doc-wireframe doc-wireframe-b">
          <div className="doc-wf-head">
            <span className="doc-wf-tag" />
            <span className="doc-wf-meta" />
          </div>
          <div className="doc-wf-line w-[76%]" />
          <div className="doc-wf-line w-[90%]" />
          <div className="doc-wf-line w-[68%]" />
          <div className="doc-wf-hl-emerald w-[78%]" />
          <div className="doc-wf-line w-[82%]" />
        </div>

        {/* Subtle center divider horizon hairline + diamond pivot */}
        <div className="center-axis-line" />
      </div>
    </div>
  );
}