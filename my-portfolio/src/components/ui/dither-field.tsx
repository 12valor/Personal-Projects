"use client";

import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export type DitherMaskVariant = "none" | "section" | "edges-bottom" | "perimeter";

export interface DitherFieldProps {
  className?: string;
  pixelSize?: number;
  gap?: number;
  speed?: number;
  density?: number;
  interactive?: boolean;
  mask?: DitherMaskVariant;
}

// Standard 8x8 Bayer ordered dithering matrix (values 0..63 normalized to 0..1)
const BAYER_8X8: readonly number[] = [
  0, 48, 12, 60, 3, 51, 15, 63,
  32, 16, 44, 28, 35, 19, 47, 31,
  8, 56, 4, 52, 11, 59, 7, 55,
  40, 24, 36, 20, 43, 27, 39, 23,
  2, 50, 14, 62, 1, 49, 13, 61,
  34, 18, 46, 30, 33, 17, 45, 29,
  10, 58, 6, 54, 9, 57, 5, 53,
  42, 26, 38, 22, 41, 25, 37, 21,
].map((v) => (v + 0.5) / 64);

const MASK_STYLES: Record<DitherMaskVariant, React.CSSProperties | undefined> = {
  none: undefined,
  section: {
    maskImage:
      "radial-gradient(ellipse 90% 80% at 50% 55%, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.85) 68%, transparent 100%)",
    WebkitMaskImage:
      "radial-gradient(ellipse 90% 80% at 50% 55%, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.85) 68%, transparent 100%)",
  },
  "edges-bottom": {
    maskImage:
      "radial-gradient(ellipse 80% 62% at 45% 28%, transparent 12%, rgba(0,0,0,0.22) 52%, rgba(0,0,0,0.95) 100%)",
    WebkitMaskImage:
      "radial-gradient(ellipse 80% 62% at 45% 28%, transparent 12%, rgba(0,0,0,0.22) 52%, rgba(0,0,0,0.95) 100%)",
  },
  perimeter: {
    maskImage:
      "radial-gradient(ellipse 76% 58% at 50% 56%, transparent 24%, rgba(0,0,0,0.16) 60%, rgba(0,0,0,0.92) 100%)",
    WebkitMaskImage:
      "radial-gradient(ellipse 76% 58% at 50% 56%, transparent 24%, rgba(0,0,0,0.16) 60%, rgba(0,0,0,0.92) 100%)",
  },
};

export function DitherField({
  className,
  pixelSize = 4,
  gap = 1,
  speed = 0.28,
  density = 0.45,
  interactive = true,
  mask = "none",
}: DitherFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const parent = canvas.parentElement;
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = reducedMotionQuery.matches;
    let isDark = document.documentElement.classList.contains("dark");
    let isInView = true;
    let isPageVisible = !document.hidden;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let lastDrawMs = 0;
    let time = 0;

    // Smoothly interpolated pointer position in normalized [0..1] coordinates
    const pointer = {
      active: false,
      targetX: 0.5,
      targetY: 0.5,
      x: 0.5,
      y: 0.5,
      strength: 0,
    };

    const step = Math.max(2, pixelSize + gap);
    const frameIntervalMs = 1000 / 24; // 24fps gives crisp retro-digital motion at minimal CPU cost

    const drawFrame = (t: number) => {
      if (width === 0 || height === 0) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cols = Math.ceil(width / step);
      const rows = Math.ceil(height / step);

      // Two-level monochromatic palette adapted to light & dark theme
      const primaryColor = isDark ? "rgba(247, 246, 242, 0.22)" : "rgba(15, 15, 18, 0.16)";
      const secondaryColor = isDark ? "rgba(161, 165, 178, 0.11)" : "rgba(113, 113, 122, 0.10)";

      // Ease pointer position & hover intensity
      const targetStrength = pointer.active ? 1 : 0;
      pointer.strength += (targetStrength - pointer.strength) * 0.12;
      pointer.x += (pointer.targetX - pointer.x) * 0.14;
      pointer.y += (pointer.targetY - pointer.y) * 0.14;

      const invCols = 1 / Math.max(1, cols);
      const invRows = 1 / Math.max(1, rows);

      // Bucket rects by tone to minimize canvas fillStyle switches
      const primaryRects: number[] = [];
      const secondaryRects: number[] = [];

      for (let row = 0; row < rows; row++) {
        const ny = row * invRows;
        const bayerRow = (row & 7) << 3;
        const y = row * step;

        for (let col = 0; col < cols; col++) {
          const nx = col * invCols;
          const threshold = BAYER_8X8[bayerRow | (col & 7)];

          // Layered slow diagonal wave field
          const waveA = Math.sin(nx * 5.2 + ny * 2.8 - t * 1.15);
          const waveB = Math.cos(nx * 3.1 - ny * 4.6 + t * 0.75);
          const waveC = Math.sin((nx + ny) * 8.4 + t * 0.55) * 0.35;
          let field = (waveA * 0.45 + waveB * 0.35 + waveC + 1.15) * 0.46;

          // Subtle spatial bias toward outer/lower regions
          const edgeBias = Math.max(Math.abs(nx - 0.5) * 0.32, ny * 0.28);
          field = field * density + edgeBias * density;

          // Gentle cursor-reactive ripple & brightening
          if (interactive && pointer.strength > 0.01) {
            const dx = (nx - pointer.x) * (width / Math.max(1, height));
            const dy = ny - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 0.18) {
              const dist = Math.sqrt(distSq);
              const influence = (1 - dist / 0.425) * pointer.strength;
              const ripple = Math.sin(dist * 24 - t * 3.2) * 0.08 * influence;
              field += influence * 0.28 + ripple;
            }
          }

          if (field > threshold) {
            const x = col * step;
            if (field - threshold > 0.18) {
              primaryRects.push(x, y);
            } else {
              secondaryRects.push(x, y);
            }
          }
        }
      }

      if (secondaryRects.length > 0) {
        ctx.fillStyle = secondaryColor;
        for (let i = 0; i < secondaryRects.length; i += 2) {
          ctx.fillRect(secondaryRects[i], secondaryRects[i + 1], pixelSize, pixelSize);
        }
      }

      if (primaryRects.length > 0) {
        ctx.fillStyle = primaryColor;
        for (let i = 0; i < primaryRects.length; i += 2) {
          ctx.fillRect(primaryRects[i], primaryRects[i + 1], pixelSize, pixelSize);
        }
      }
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      if (!isInView || !isPageVisible || reducedMotion) {
        rafId = 0;
        return;
      }

      if (now - lastDrawMs >= frameIntervalMs) {
        const dt = lastDrawMs ? Math.min(0.1, (now - lastDrawMs) / 1000) : 0.04;
        lastDrawMs = now;
        time += dt * speed;
        drawFrame(time);
      }

      rafId = requestAnimationFrame(tick);
    };

    const startOrDrawStatic = () => {
      if (reducedMotion) {
        stopLoop();
        drawFrame(0.6);
        return;
      }
      if (isInView && isPageVisible && !rafId) {
        lastDrawMs = 0;
        rafId = requestAnimationFrame(tick);
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(0, Math.floor(rect.width));
      height = Math.max(0, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      drawFrame(reducedMotion ? 0.6 : time);
    };

    resize();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        isInView = entry.isIntersecting;
        if (isInView) {
          startOrDrawStatic();
        } else {
          stopLoop();
        }
      },
      { rootMargin: "120px 0px" },
    );
    intersectionObserver.observe(canvas);

    const themeObserver = new MutationObserver(() => {
      const nextDark = document.documentElement.classList.contains("dark");
      if (nextDark !== isDark) {
        isDark = nextDark;
        drawFrame(reducedMotion ? 0.6 : time);
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    const handleVisibility = () => {
      isPageVisible = !document.hidden;
      if (isPageVisible) startOrDrawStatic();
      else stopLoop();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    const handleReducedMotion = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      startOrDrawStatic();
    };
    reducedMotionQuery.addEventListener?.("change", handleReducedMotion);

    const handlePointerMove = (e: PointerEvent) => {
      if (!interactive || reducedMotion || !parent) return;
      const rect = parent.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointer.active = true;
      pointer.targetX = (e.clientX - rect.left) / rect.width;
      pointer.targetY = (e.clientY - rect.top) / rect.height;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    if (interactive && parent) {
      parent.addEventListener("pointermove", handlePointerMove, { passive: true });
      parent.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    }

    startOrDrawStatic();

    return () => {
      stopLoop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      reducedMotionQuery.removeEventListener?.("change", handleReducedMotion);
      if (interactive && parent) {
        parent.removeEventListener("pointermove", handlePointerMove);
        parent.removeEventListener("pointerleave", handlePointerLeave);
      }
    };
  }, [pixelSize, gap, speed, density, interactive]);

  return (
    <div
      aria-hidden="true"
      style={MASK_STYLES[mask]}
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        // Lightweight static square-grid fallback before hydration or if canvas is unsupported
        "bg-[linear-gradient(to_right,hsl(var(--foreground)/0.03)_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--foreground)/0.03)_1px,transparent_1px)] [background-size:5px_5px]",
        className,
      )}
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
