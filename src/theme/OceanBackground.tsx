"use client";

import { useEffect, useRef } from "react";
import { lightForDepth } from "./light";
import { LightRays } from "./LightRays";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

export { LightRays };

const LIGHT_TWEEN_MS = 1200;
const FRAME_MS = 1000 / 60;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function readLight(): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--light");
  const v = Number.parseFloat(raw);
  return Number.isFinite(v) ? v : 1;
}

function writeLight(v: number): void {
  document.documentElement.style.setProperty("--light", v.toFixed(4));
}

/**
 * Fixed full-window ocean behind the UI. Animates --light on <html> over 1.2 s whenever
 * depthM changes; every layer (water, rays, caustics, vignette) reads --light from CSS.
 */
export function OceanBackground({ depthM }: { depthM: number }) {
  const reduced = usePrefersReducedMotion();
  const firstRun = useRef(true);

  useEffect(() => {
    const target = lightForDepth(depthM);
    if (firstRun.current || reduced) {
      firstRun.current = false;
      writeLight(target);
      return;
    }
    const from = readLight();
    if (Math.abs(from - target) < 0.0005) {
      writeLight(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / LIGHT_TWEEN_MS);
      writeLight(from + (target - from) * easeInOutCubic(t));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    // If the tab is hidden rAF stalls; make sure we still land on the target.
    const fallback = window.setTimeout(() => {
      cancelAnimationFrame(raf);
      writeLight(target);
    }, LIGHT_TWEEN_MS + 400);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(fallback);
    };
  }, [depthM, reduced]);

  return (
    <div className="trench-ocean" aria-hidden="true">
      <div className="trench-ocean__deep" />
      <div className="trench-ocean__sun" />
      <div className="trench-ocean__haze" />
      <LightRays />
      <div className="trench-caustics" />
      <MarineSnow reduced={reduced} />
      <div className="trench-vignette" />
    </div>
  );
}

type Flake = { x: number; y: number; r: number; vy: number; vx: number; a: number; phase: number };

function makeFlakes(w: number, h: number): Flake[] {
  const n = Math.round(Math.min(140, Math.max(40, (w * h) / 14000)));
  const flakes: Flake[] = [];
  for (let i = 0; i < n; i++) {
    const near = Math.random() < 0.15;
    flakes.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: near ? 1.1 + Math.random() * 0.9 : 0.4 + Math.random() * 0.7,
      vy: (near ? 9 : 4) + Math.random() * 6,
      vx: (Math.random() - 0.5) * 3,
      a: near ? 0.35 + Math.random() * 0.2 : 0.15 + Math.random() * 0.25,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return flakes;
}

/** Slow sinking specks. Static under reduced motion; paused while the tab is hidden. */
function MarineSnow({ reduced }: { reduced: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];
    let raf = 0;
    let last = 0;
    let running = false;

    const draw = (time: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        const twinkle = reduced ? 1 : 0.75 + 0.25 * Math.sin(time / 1400 + f.phase);
        ctx.globalAlpha = f.a * twinkle;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      canvas.width = Math.round(nw * dpr);
      canvas.height = Math.round(nh * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "rgb(205 232 238)";
      if (flakes.length === 0 || w === 0) flakes = makeFlakes(nw, nh);
      else for (const f of flakes) {
        f.x = (f.x / w) * nw;
        f.y = (f.y / h) * nh;
      }
      w = nw;
      h = nh;
      draw(performance.now());
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < FRAME_MS - 1) return;
      const dt = Math.min(0.1, last ? (now - last) / 1000 : 0);
      last = now;
      for (const f of flakes) {
        f.y += f.vy * dt;
        f.x += (f.vx + Math.sin(now / 3000 + f.phase) * 2) * dt;
        if (f.y > h + 4) {
          f.y = -4;
          f.x = Math.random() * w;
        }
        if (f.x < -4) f.x = w + 4;
        else if (f.x > w + 4) f.x = -4;
      }
      draw(now);
    };

    const start = () => {
      if (running || reduced || document.hidden) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    resize();
    start();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [reduced]);

  return <canvas ref={canvasRef} className="trench-snow" />;
}
