"use client";

import { useEffect, useRef } from "react";

export type DitherVariant = "aurora" | "desk" | "pulse" | "grid";

const BAYER_4X4 = [
  0 / 16, 8 / 16, 2 / 16, 10 / 16,
  12 / 16, 4 / 16, 14 / 16, 6 / 16,
  3 / 16, 11 / 16, 1 / 16, 9 / 16,
  15 / 16, 7 / 16, 13 / 16, 5 / 16,
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0");
  const num = Number.parseInt(full.slice(0, 6), 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Frame-deterministic Bayer 4x4 ordered-dithered backdrop for Remotion.
 * Driven purely by `t` (seconds) so seeking and MP4 exports are 100% deterministic.
 */
export function DitherBackdrop({
  t,
  accent = "#245744",
  variant = "aurora",
  baseColor = "#0B0E0D",
  highlightColor = "#E8EFE6",
  style,
}: {
  t: number;
  accent?: string;
  variant?: DitherVariant;
  baseColor?: string;
  highlightColor?: string;
  style?: React.CSSProperties;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const img = ctx.createImageData(w, h);
    const data = img.data;

    const [br, bg, bb] = hexToRgb(baseColor);
    const [ar, ag, ab] = hexToRgb(accent);
    const [hr, hg, hb] = hexToRgb(highlightColor);

    for (let y = 0; y < h; y++) {
      const ny = y / h;
      const by = (y & 3) << 2;
      for (let x = 0; x < w; x++) {
        const nx = x / w;
        const threshold = BAYER_4X4[by + (x & 3)];

        let val = 0;
        if (variant === "aurora") {
          const wave1 = Math.sin(nx * 4.2 + t * 0.9 + Math.cos(ny * 3.1 - t * 0.5));
          const wave2 = Math.cos(ny * 5.0 - t * 0.7 + nx * 2.4);
          const radial = 1 - Math.hypot(nx - 0.5, (ny - 0.48) * 1.15) * 1.25;
          val = Math.max(0, Math.min(1, 0.28 + 0.34 * wave1 + 0.2 * wave2 + 0.35 * radial));
        } else if (variant === "desk") {
          const spot = 1 - Math.hypot((nx - 0.5) * 1.1, (ny - 0.45) * 1.35) * 1.15;
          const ripple = Math.sin(nx * 3.0 + ny * 2.5 + t * 0.45) * 0.12;
          val = Math.max(0, Math.min(1, 0.22 + 0.68 * spot + ripple));
        } else if (variant === "pulse") {
          const dx = nx - 0.5;
          const dy = ny - 0.5;
          const dist = Math.hypot(dx, dy);
          const ring = Math.sin(dist * 14 - t * 4.2) * 0.32;
          const sweep = Math.sin(nx * 5 + t * 2.1) * 0.22;
          val = Math.max(0, Math.min(1, 0.48 + ring + sweep - dist * 0.35));
        } else {
          const gx = Math.sin(nx * 10 + t * 1.2) * Math.cos(ny * 6 - t * 0.8);
          val = Math.max(0, Math.min(1, 0.42 + 0.4 * gx));
        }

        const idx = (y * w + x) * 4;
        // 3-stop dithered quantization: base -> accent -> highlight
        if (val < 0.55) {
          const local = val / 0.55;
          const hit = local > threshold;
          data[idx] = hit ? ar : br;
          data[idx + 1] = hit ? ag : bg;
          data[idx + 2] = hit ? ab : bb;
        } else {
          const local = (val - 0.55) / 0.45;
          const hit = local > threshold;
          data[idx] = hit ? hr : ar;
          data[idx + 1] = hit ? hg : ag;
          data[idx + 2] = hit ? hb : ab;
        }
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
  }, [t, accent, variant, baseColor, highlightColor]);

  return (
    <canvas
      ref={canvasRef}
      width={240}
      height={135}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        imageRendering: "pixelated",
        ...style,
      }}
    />
  );
}
