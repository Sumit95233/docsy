"use client";

import { useEffect, useRef } from "react";

const CONTOUR_PATHS = [
  "M-80 540C200 410 470 590 760 440C1020 305 1290 450 1560 320",
  "M-80 572C210 442 480 618 770 472C1030 340 1300 482 1560 356",
  "M-80 604C220 476 490 646 780 504C1040 374 1310 512 1560 392",
  "M-80 636C230 510 500 674 790 536C1050 408 1320 544 1560 428",
  "M-80 668C240 544 510 702 800 568C1060 442 1330 574 1560 464",
  "M-80 700C250 578 520 730 810 600C1070 476 1340 606 1560 500",
  "M-80 732C260 612 530 758 820 632C1080 510 1350 636 1560 536",
  "M-80 764C270 646 540 786 830 664C1090 544 1360 668 1560 572",
];

const PULSE_INDICES = [
  { idx: 1, dur: "11s", delay: "0s" },
  { idx: 3, dur: "14s", delay: "3.5s" },
  { idx: 6, dur: "12.5s", delay: "6s" },
];

export function CourtroomBackdrop() {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const handleMove = (e: PointerEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      el.style.setProperty("--px", `${(nx * -18).toFixed(1)}px`);
      el.style.setProperty("--py", `${(ny * -14).toFixed(1)}px`);
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => window.removeEventListener("pointermove", handleMove);
  }, []);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Layer 1: Smooth studio silk mesh gradient */}
      <div className="bg-silk-mesh absolute inset-0" />

      {/* Layer 2: Softly drifting atmospheric studio lights */}
      <div className="bg-beam-left" />
      <div className="bg-beam-right" />

      {/* Layer 3: Animated curved horizon dome glow */}
      <div className="bg-horizon-arc" />

      {/* Layer 4: Smoothly gliding architectural perspective floor grid */}
      <div className="bg-perspective-grid bg-grid-scroll" />

      {/* Layer 5: Sweeping silk topographic contours + traveling fiber-optic light signals */}
      <svg
        viewBox="0 0 1440 820"
        preserveAspectRatio="xMidYMid slice"
        className="bg-contours bg-parallax-layer absolute inset-0 h-full w-full"
        fill="none"
      >
        <defs>
          <linearGradient id="contour-stroke" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#94A3B8" stopOpacity="0" />
            <stop offset="20%" stopColor="#94A3B8" stopOpacity="0.45" />
            <stop offset="48%" stopColor="#10B981" stopOpacity="0.72" />
            <stop offset="76%" stopColor="#94A3B8" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#94A3B8" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="contour-pulse" x1="0" y1="0" x2="1440" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6EE7B7" stopOpacity="0" />
            <stop offset="35%" stopColor="#6EE7B7" stopOpacity="0.95" />
            <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </linearGradient>
        </defs>

        <g className="bg-contour-drift">
          {CONTOUR_PATHS.map((d, idx) => (
            <path
              key={idx}
              d={d}
              stroke="url(#contour-stroke)"
              strokeWidth={idx === 2 || idx === 5 ? 1.25 : 0.9}
              strokeOpacity={0.14 + (idx % 3) * 0.06}
            />
          ))}

          {/* Silky fiber-optic pulses gliding along selected contour ribbons */}
          {PULSE_INDICES.map(({ idx, dur, delay }) => (
            <path
              key={`pulse-${idx}`}
              d={CONTOUR_PATHS[idx]}
              stroke="url(#contour-pulse)"
              strokeWidth="1.65"
              strokeLinecap="round"
              pathLength={100}
              className="contour-signal"
              style={
                {
                  "--sig-dur": dur,
                  "--sig-delay": delay,
                } as React.CSSProperties
              }
            />
          ))}
        </g>
      </svg>

      {/* Layer 6: Subtle receding dot paper */}
      <div className="clean-dot-paper" />

      {/* Layer 7: Subtle cinema film grain */}
      <div className="bg-film-grain absolute inset-0" />
    </div>
  );
}
