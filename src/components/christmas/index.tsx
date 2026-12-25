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

/** 顶部带状雪：Threads 式星形雪花，只在页面最顶部飘落一小段就淡出。 */
const SNOW_BAND_HEIGHT = 132;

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
    let raf = 0;

    type Flake = {
      x: number;
      y: number;
      /** 半径 2–7px，即直径 4–14px */
      r: number;
      speed: number;
      sway: number;
      phase: number;
      alpha: number;
      rotation: number;
      rotationSpeed: number;
      /** 飘到这个高度就淡出消失（带内 70–120px） */
      maxY: number;
      /** 少数大而模糊的雪花，做出景深 */
      blurred: boolean;
      /** 浅底上混一点蓝灰，纯白会看不见 */
      tinted: boolean;
    };
    let flakes: Flake[] = [];

    const spawn = (anywhere: boolean): Flake => {
      const blurred = Math.random() < 0.18;
      return {
        x: Math.random() * width,
        y: anywhere ? Math.random() * SNOW_BAND_HEIGHT * 0.8 : -8 - Math.random() * 10,
        r: blurred ? 5 + Math.random() * 2 : 2 + Math.random() * 4,
        speed: 0.12 + Math.random() * 0.33,
        sway: 0.2 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        alpha: blurred ? 0.16 + Math.random() * 0.18 : 0.3 + Math.random() * 0.45,
        rotation: Math.random() * Math.PI,
        rotationSpeed: (Math.random() - 0.5) * 0.004,
        maxY: 70 + Math.random() * 50,
        blurred,
        tinted: Math.random() < 0.55,
      };
    };

    const resize = () => {
      width = window.innerWidth;
      canvas.width = width * dpr;
      canvas.height = SNOW_BAND_HEIGHT * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(42, Math.floor(width / 36));
      flakes = Array.from({ length: count }, () => spawn(true));
    };

    const drawFlake = (f: Flake) => {
      // 顶部淡入、接近 maxY 时淡出，不留硬切边
      const fadeIn = Math.min(1, Math.max(0, (f.y + 8) / 18));
      const fadeOut = Math.min(1, Math.max(0, (f.maxY - f.y) / 36));
      const alpha = f.alpha * fadeIn * fadeOut;
      if (alpha <= 0.01) return;

      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rotation);
      ctx.lineCap = "round";
      ctx.lineWidth = Math.max(1, f.r * 0.32);
      ctx.strokeStyle = f.tinted
        ? `rgba(148, 163, 184, ${alpha})`
        : `rgba(255, 255, 255, ${alpha})`;
      if (f.blurred) {
        ctx.shadowColor = f.tinted ? "rgba(148, 163, 184, 0.8)" : "rgba(255, 255, 255, 0.9)";
        ctx.shadowBlur = 6;
      }
      // 六角星形：三条线交叉，不是圆点
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const angle = (i * Math.PI) / 3;
        const dx = Math.cos(angle) * f.r;
        const dy = Math.sin(angle) * f.r;
        ctx.moveTo(-dx, -dy);
        ctx.lineTo(dx, dy);
      }
      ctx.stroke();
      ctx.restore();
    };

    const tick = (t: number) => {
      ctx.clearRect(0, 0, width, SNOW_BAND_HEIGHT);
      flakes = flakes.map((f) => {
        f.y += f.speed;
        f.x += Math.sin(t / 1800 + f.phase) * f.sway * 0.3;
        f.rotation += f.rotationSpeed;
        return f.y > f.maxY ? spawn(false) : f;
      });
      flakes.forEach(drawFlake);
      raf = requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener("resize", resize);
    if (reduced) {
      // 减少动态效果时只在顶部带里画一层静止的星形雪花
      ctx.clearRect(0, 0, width, SNOW_BAND_HEIGHT);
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
      className="pointer-events-none fixed left-0 right-0 top-0 z-[70] w-full"
      style={{
        height: SNOW_BAND_HEIGHT,
        // 底部渐隐，和雪花自身淡出叠加，避免带状硬边
        maskImage: "linear-gradient(to bottom, black 55%, transparent 100%)",
        WebkitMaskImage: "linear-gradient(to bottom, black 55%, transparent 100%)",
      }}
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
      className="pointer-events-none absolute left-0 right-0 top-0 h-[22px] w-full"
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
