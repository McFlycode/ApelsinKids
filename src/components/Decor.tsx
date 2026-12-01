"use client";

import { useEffect, useRef } from "react";
import { motion, useMotionValue, useTransform, type MotionValue } from "motion/react";

/* ───────── Гирлянда: провод с лампочками, которые зажигаются по очереди ───────── */

const ARCS = 8;
const ARC_W = 180;
const DROOP = 34;
const BULB_T = [0.2, 0.5, 0.8];

export function Garland() {
  const bulbs: { x: number; y: number; i: number }[] = [];
  let d = `M0,6`;
  for (let a = 0; a < ARCS; a++) {
    const x0 = a * ARC_W;
    d += ` Q${x0 + ARC_W / 2},${6 + DROOP * 2} ${x0 + ARC_W},6`;
    for (const t of BULB_T) {
      bulbs.push({
        x: x0 + ARC_W * t,
        y: 6 + 2 * (1 - t) * t * DROOP * 2,
        i: bulbs.length,
      });
    }
  }
  return (
    <svg
      className="garland"
      viewBox={`0 0 ${ARCS * ARC_W} 96`}
      preserveAspectRatio="xMidYMin slice"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="bulb-glow">
          <stop offset="0" stopColor="#ffd27a" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ffd27a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path d={d} className="garland__wire" />
      {bulbs.map((b) => (
        <g key={b.i} className="garland__bulb" style={{ "--i": b.i } as React.CSSProperties}>
          <circle cx={b.x} cy={b.y + 9} r="22" className="garland__glow" />
          <rect x={b.x - 3} y={b.y - 2} width="6" height="6" rx="1.5" className="garland__cap" />
          <ellipse cx={b.x} cy={b.y + 10} rx="6.5" ry="8.5" className="garland__lamp" />
        </g>
      ))}
    </svg>
  );
}

/* ───────── Снег на canvas: рисуется только пока секция видна ───────── */

export function Snow({ density = 70 }: { density?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    type Flake = { x: number; y: number; r: number; v: number; sway: number; phase: number; a: number };
    let flakes: Flake[] = [];

    const seed = (anywhere: boolean): Flake => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -10,
      r: 1.2 + Math.random() * 3.2,
      v: 0.25 + Math.random() * 0.75,
      sway: 0.3 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      a: 0.35 + Math.random() * 0.55,
    });

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(density * Math.min(1, w / 1200 + 0.35));
      flakes = Array.from({ length: count }, () => seed(true));
    };

    const tick = (time: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.v;
        f.x += Math.sin(time / 1400 + f.phase) * f.sway * 0.35;
        if (f.y > h + 10) Object.assign(f, seed(false));
        ctx.globalAlpha = f.a;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = "#fffaf0";
        ctx.fill();
      }
      if (visible) raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([entry]) => {
      const was = visible;
      visible = entry.isIntersecting;
      if (visible && !was) raf = requestAnimationFrame(tick);
    });

    resize();
    io.observe(canvas);
    window.addEventListener("resize", resize);
    return () => {
      visible = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, [density]);

  return <canvas ref={ref} className="snow" aria-hidden="true" />;
}

/* ───────── Фетровые сугробы с прошитым краем ───────── */

const HILLS = [
  "M0,118 Q180,36 360,108 Q520,28 720,98 Q900,18 1080,104 Q1260,38 1440,108 V230 H0 Z",
  "M0,160 Q120,88 300,150 Q470,78 660,150 Q840,84 1020,150 Q1220,78 1440,150 V230 H0 Z",
  "M0,196 Q200,124 420,188 Q640,128 860,188 Q1080,128 1250,184 Q1360,152 1440,178 V230 H0 Z",
];
const STITCH = [
  "M0,132 Q180,50 360,122 Q520,42 720,112 Q900,32 1080,118 Q1260,52 1440,122",
  "M0,174 Q120,102 300,164 Q470,92 660,164 Q840,98 1020,164 Q1220,92 1440,164",
  "M0,210 Q200,138 420,202 Q640,142 860,202 Q1080,142 1250,198 Q1360,166 1440,192",
];

// Дальние сугробы при прокрутке отстают сильнее ближних.
const HILL_DEPTH = [70, 34, 0];

function Hill({ index, color, scroll }: { index: number; color: string; scroll?: MotionValue<number> }) {
  const fallback = useMotionValue(0);
  const y = useTransform(scroll ?? fallback, (v) => v * HILL_DEPTH[index]);
  return (
    <motion.g style={{ y }}>
      <path d={HILLS[index]} fill={color} />
      <path d={STITCH[index]} className="hills__stitch" />
    </motion.g>
  );
}

export function Hills({
  colors,
  className = "",
  scroll,
}: {
  /** от дальнего сугроба к ближнему; ближний совпадает с фоном следующей секции */
  colors: [string, string, string];
  className?: string;
  /** Прогресс прокрутки секции 0…1 — сугробы расходятся по глубине */
  scroll?: MotionValue<number>;
}) {
  return (
    <svg
      className={`hills ${className}`}
      viewBox="0 0 1440 230"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {colors.map((color, i) => (
        <Hill key={i} index={i} color={color} scroll={scroll} />
      ))}
    </svg>
  );
}

/* ───────── Фетровая ёлка ───────── */

export function FeltTree({ className = "", lights = true }: { className?: string; lights?: boolean }) {
  return (
    <svg className={`tree ${className}`} viewBox="0 0 120 170" aria-hidden="true">
      <rect x="52" y="140" width="16" height="26" rx="4" fill="#6b4226" />
      <path d="M60 58 L108 146 Q60 158 12 146 Z" fill="#2f6b45" />
      <path d="M60 30 L98 106 Q60 118 22 106 Z" fill="#37794f" />
      <path d="M60 6 L88 66 Q60 76 32 66 Z" fill="#3f8758" />
      <path d="M60 6 L76 40 Q68 34 60 40 Q52 34 44 40 Z" fill="#fdfaf3" />
      <path d="M30 96 Q45 104 60 99 Q76 106 91 97" className="tree__stitch" />
      <path d="M20 136 Q40 146 60 140 Q82 148 101 137" className="tree__stitch" />
      {lights && (
        <g className="tree__lights">
          <circle cx="44" cy="62" r="3.4" />
          <circle cx="72" cy="88" r="3.4" />
          <circle cx="38" cy="112" r="3.4" />
          <circle cx="80" cy="128" r="3.4" />
          <circle cx="58" cy="122" r="3.4" />
        </g>
      )}
    </svg>
  );
}

/* ───────── Фетровая снежинка ───────── */

export function Snowflake({ className = "" }: { className?: string }) {
  const arm = "M0,-4 V-34 M0,-18 L-9,-27 M0,-18 L9,-27 M0,-27 L-6,-33 M0,-27 L6,-33";
  return (
    <svg className={`flake ${className}`} viewBox="-40 -40 80 80" aria-hidden="true">
      {[0, 60, 120, 180, 240, 300].map((r) => (
        <path key={r} d={arm} transform={`rotate(${r})`} />
      ))}
      <circle r="5" />
    </svg>
  );
}
