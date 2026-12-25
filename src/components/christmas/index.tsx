"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 圣诞氛围：细雪 + 侧边栏暖白小灯 + 头像圣诞帽。
 * 只在每年 12 月 24–26 日（本地日期）出现，过了自动消失。
 * 客户端挂载后再判断日期，避免 SSG 水合不一致。
 */
export function useIsChristmas() {
  const [isChristmas, setIsChristmas] = useState(false);

  useEffect(() => {
    const now = new Date();
    setIsChristmas(now.getMonth() === 11 && now.getDate() >= 24 && now.getDate() <= 26);
  }, []);

  return isChristmas;
}

/** 全站细雪：小、慢、低密度，不挡点击；尊重 prefers-reduced-motion。 */
export function ChristmasSnow() {
  const isChristmas = useIsChristmas();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!isChristmas) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let raf = 0;

    type Flake = { x: number; y: number; r: number; speed: number; sway: number; phase: number; alpha: number };
    let flakes: Flake[] = [];

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(90, Math.floor(width / 16));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 1 + Math.random() * 2.2,
        speed: 0.25 + Math.random() * 0.55,
        sway: 0.3 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.45 + Math.random() * 0.45,
      }));
    };

    const drawFlake = (f: Flake) => {
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      // 略带蓝灰的白，落在白卡片上也能看见
      ctx.fillStyle = `rgba(248, 250, 255, ${f.alpha})`;
      ctx.shadowColor = "rgba(148, 163, 184, 0.55)";
      ctx.shadowBlur = 3;
      ctx.fill();
      ctx.shadowBlur = 0;
    };

    const tick = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.y += f.speed;
        f.x += Math.sin(t / 1600 + f.phase) * f.sway * 0.35;
        if (f.y > height + 4) {
          f.y = -4;
          f.x = Math.random() * width;
        }
        drawFlake(f);
      }
      raf = requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener("resize", resize);
    if (reduced) {
      // 减少动态效果时只画一层静止的雪点
      ctx.clearRect(0, 0, width, height);
      flakes.forEach(drawFlake);
    } else {
      raf = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [isChristmas]);

  if (!isChristmas) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[70] h-full w-full"
    />
  );
}

const BULBS = [0.06, 0.18, 0.3, 0.42, 0.54, 0.66, 0.78, 0.9];

/** 侧边栏顶部一小段暖白小灯，辉光克制，不用彩虹色。 */
export function ChristmasLights() {
  const isChristmas = useIsChristmas();
  if (!isChristmas) return null;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 22"
      preserveAspectRatio="none"
      className="pointer-events-none absolute left-3 right-3 top-0 h-[22px] w-[calc(100%-24px)]"
    >
      <path d="M0 2 Q 50 16 100 8 T 200 2" fill="none" stroke="rgba(120,113,108,0.45)" strokeWidth="1" />
      {BULBS.map((p, i) => {
        const x = p * 200;
        // 沿着下垂的线粗略取 y
        const y = 2 + Math.sin(p * Math.PI) * 7 + (i % 2) * 1.5;
        return (
          <g key={p}>
            <line x1={x} y1={y} x2={x} y2={y + 3} stroke="rgba(120,113,108,0.5)" strokeWidth="1" />
            <circle cx={x} cy={y + 6} r="5.5" fill="rgba(253, 224, 171, 0.35)" />
            <circle cx={x} cy={y + 6} r="2.4" fill={i % 3 === 2 ? "#fbbf24" : "#fde68a"} />
          </g>
        );
      })}
    </svg>
  );
}

/** 头像右上角斜戴的圣诞帽（SVG，不用图片）。父元素需 relative。 */
export function SantaHat() {
  const isChristmas = useIsChristmas();
  if (!isChristmas) return null;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 40"
      className="pointer-events-none absolute -right-2 -top-3 w-8 rotate-[18deg] drop-shadow-sm"
    >
      <path d="M8 30 Q14 8 34 4 Q28 14 34 24 Q38 28 36 31 Z" fill="#dc2626" />
      <rect x="5" y="28" width="32" height="7" rx="3.5" fill="#ffffff" />
      <circle cx="36" cy="5" r="5" fill="#ffffff" />
    </svg>
  );
}
