"use client";

import { useEffect, useRef } from "react";

interface Spark {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  phase: number;
  tint: "emerald" | "cyan" | "pearl";
}

function createSparks(count: number): Spark[] {
  const tints: Spark["tint"][] = ["emerald", "cyan", "pearl"];
  return Array.from({ length: count }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.75 + Math.random() * 1.4,
    vy: 0.008 + Math.random() * 0.015,
    vx: (Math.random() - 0.5) * 0.005,
    alpha: 0.28 + Math.random() * 0.42,
    phase: Math.random() * Math.PI * 2,
    tint: tints[i % tints.length],
  }));
}

export function CourtroomBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let isDark = document.documentElement.getAttribute("data-theme") === "dark";

    const mo = new MutationObserver(() => {
      isDark = document.documentElement.getAttribute("data-theme") === "dark";
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    let w = 0;
    let h = 0;
    let dpr = 1;

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const pointer = { x: 0.5, y: 0.36, tx: 0.5, ty: 0.36, active: false, lastMove: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = e.clientX / Math.max(w, 1);
      pointer.ty = e.clientY / Math.max(h, 1);
      pointer.active = true;
      pointer.lastMove = performance.now();
    };
    const onPointerLeave = () => {
      pointer.active = false;
      pointer.tx = 0.5;
      pointer.ty = 0.36;
    };

    const sparks = createSparks(22);
    const ROW_COUNT = 13;
    const COL_SEGMENTS = 40;
    let rafId = 0;
    let paused = false;
    let lastDraw = 0;
    const startTime = performance.now();

    const drawFrame = (now: number) => {
      if (paused) return;

      // Adaptive pacing: crisp 60fps while moving mouse, smooth ~30fps cruise when idle
      const isActive = now - pointer.lastMove < 1200;
      const minGap = isActive ? 15 : 32;
      if (!prefersReduced && lastDraw && now - lastDraw < minGap) {
        rafId = requestAnimationFrame(drawFrame);
        return;
      }
      lastDraw = now;

      const t = (now - startTime) * 0.001;
      pointer.x += (pointer.tx - pointer.x) * 0.065;
      pointer.y += (pointer.ty - pointer.y) * 0.065;

      const mx = pointer.x * w;
      const my = pointer.y * h;
      const liftFalloff = (Math.min(w, h) * 0.22) ** 2;

      ctx.clearRect(0, 0, w, h);

      // 1. Soft interactive spotlight pool following pointer
      const spotR = Math.max(w, h) * 0.36;
      const spot = ctx.createRadialGradient(mx, my, 0, mx, my, spotR);
      if (isDark) {
        spot.addColorStop(0, "rgba(16, 185, 129, 0.14)");
        spot.addColorStop(0.4, "rgba(56, 189, 248, 0.07)");
        spot.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else {
        spot.addColorStop(0, "rgba(16, 185, 129, 0.09)");
        spot.addColorStop(0.45, "rgba(56, 189, 248, 0.05)");
        spot.addColorStop(1, "rgba(255, 255, 255, 0)");
      }
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, w, h);

      // 2. Perspective-projected 3D silk ribbon wave field (zero ctx.save/restore!)
      const horizonY = h * 0.36;
      const spanY = h * 0.72;
      const bleedX = w * 0.08;
      const widthSpan = w + bleedX * 2;
      const nodes: { x: number; y: number; r: number; color: string }[] = [];

      for (let r = 0; r < ROW_COUNT; r++) {
        const depth = r / (ROW_COUNT - 1);
        const eased = depth * depth * 0.72 + depth * 0.28;
        const baseY = horizonY + eased * spanY;
        const amp = 14 + eased * 42;
        const freq = 0.0024 + (1 - depth) * 0.0009;
        const phase = t * (0.46 + depth * 0.18) + r * 0.44;
        const alphaBase = isDark ? 0.08 + depth * 0.25 : 0.06 + depth * 0.16;
        const highlightMix = isDark ? 0.18 + depth * 0.32 : 0.10 + depth * 0.18;

        const grad = ctx.createLinearGradient(0, baseY, w, baseY);
        grad.addColorStop(0, "rgba(148, 163, 184, 0)");
        grad.addColorStop(
          0.24,
          isDark
            ? `rgba(56, 189, 248, ${alphaBase.toFixed(3)})`
            : `rgba(2, 132, 199, ${alphaBase.toFixed(3)})`
        );
        grad.addColorStop(
          0.5,
          isDark
            ? `rgba(52, 211, 153, ${highlightMix.toFixed(3)})`
            : `rgba(5, 150, 105, ${highlightMix.toFixed(3)})`
        );
        grad.addColorStop(
          0.78,
          isDark
            ? `rgba(148, 163, 184, ${(alphaBase * 0.92).toFixed(3)})`
            : `rgba(71, 85, 105, ${(alphaBase * 0.85).toFixed(3)})`
        );
        grad.addColorStop(1, "rgba(148, 163, 184, 0)");

        ctx.beginPath();
        for (let c = 0; c <= COL_SEGMENTS; c++) {
          const x = -bleedX + (c / COL_SEGMENTS) * widthSpan;
          const w1 = Math.sin(x * freq + phase);
          const w2 = Math.cos(x * freq * 1.65 - phase * 0.65 + r * 0.25) * 0.45;
          const dx = x - mx;
          const dy = baseY - my;
          const dist2 = dx * dx + dy * dy;
          const lift = Math.exp(-dist2 / liftFalloff) * (pointer.active ? 26 : 12);
          const y = baseY + (w1 + w2) * amp - lift * (0.4 + depth * 0.6);

          if (c === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);

          if (c > 2 && c < COL_SEGMENTS - 2 && c % 4 === 0 && r % 2 === 0) {
            const glow = Math.exp(-dist2 / 48400);
            const twinkle = 0.45 + 0.55 * Math.sin(t * 2.1 + r * 1.7 + c * 0.9);
            const dotA = (isDark ? 0.14 : 0.08) * depth * twinkle + glow * (isDark ? 0.68 : 0.35);
            if (dotA > 0.07) {
              const color =
                glow > 0.25
                  ? isDark
                    ? `rgba(110, 231, 183, ${Math.min(dotA, 0.95).toFixed(3)})`
                    : `rgba(5, 150, 105, ${Math.min(dotA, 0.72).toFixed(3)})`
                  : isDark
                    ? `rgba(186, 230, 253, ${Math.min(dotA, 0.82).toFixed(3)})`
                    : `rgba(15, 23, 42, ${Math.min(dotA, 0.38).toFixed(3)})`;
              nodes.push({ x, y, r: 1.0 + depth * 0.85 + glow * 1.6, color });
            }
          }
        }

        ctx.strokeStyle = grad;
        ctx.lineWidth = r % 4 === 0 ? 1.25 : 0.75;
        ctx.stroke();
      }

      // 3. Draw collected glowing lattice intersection nodes in one fast pass
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        ctx.fillStyle = n.color;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Sparse rising bokeh glints
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        const sy = prefersReduced ? s.y : (s.y - t * s.vy) % 1;
        const py = (sy < 0 ? sy + 1 : sy) * h;
        const px = (((s.x + Math.sin(t * 0.45 + s.phase) * 0.014 + t * s.vx) % 1) + 1) % 1 * w;
        const pulse = 0.45 + 0.55 * Math.sin(t * 1.8 + s.phase);
        const edgeFade = Math.sin(Math.min(Math.max(py / h, 0), 1) * Math.PI);
        const a = s.alpha * pulse * edgeFade * (isDark ? 0.92 : 0.42);
        if (a <= 0.04) continue;

        ctx.fillStyle =
          s.tint === "emerald"
            ? isDark
              ? `rgba(52, 211, 153, ${a.toFixed(3)})`
              : `rgba(5, 150, 105, ${a.toFixed(3)})`
            : s.tint === "cyan"
              ? isDark
                ? `rgba(56, 189, 248, ${a.toFixed(3)})`
                : `rgba(2, 132, 199, ${a.toFixed(3)})`
              : isDark
                ? `rgba(226, 232, 240, ${a.toFixed(3)})`
                : `rgba(15, 23, 42, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced && !paused) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        paused = true;
        cancelAnimationFrame(rafId);
      } else if (!prefersReduced) {
        paused = false;
        lastDraw = 0;
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerleave", onPointerLeave);
    document.addEventListener("visibilitychange", onVisibility);

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      paused = true;
      cancelAnimationFrame(rafId);
      mo.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerleave", onPointerLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <div className="bg-silk-mesh absolute inset-0" />
      <div className="bg-spotlight-cone" />
      <div className="bg-beam-left" />
      <div className="bg-beam-right" />
      <div className="bg-horizon-arc" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div className="clean-dot-paper" />
      <div className="bg-film-grain absolute inset-0" />
    </div>
  );
}
