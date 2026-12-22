"use client";

import { useEffect, useRef } from "react";
import { MAX_DEPTH_M } from "@/src/config/game";
import { bugY, viewFor, WORLD_H } from "./layout";
import { paintWorld, type Painted } from "./paint";
import { spriteCanvas, type SpriteName } from "./sprites";

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Virtual pixels between the copies the bug leaves behind while it falls. */
const GHOST_GAP = 26;
const GHOSTS = 14;

export type WorldProps = {
  depth: number;
  /** Where the bug sits, as a fraction of the window height. */
  bugAt?: number;
  hideBug?: boolean;
};

/** The whole fall as one tall painting: a camera, a few live parts, and a bug that smears like a stuck window. */
export function World({ depth, bugAt = 0.27, hideBug = false }: WorldProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const props = useRef({ depth, bugAt, hideBug });
  useEffect(() => {
    props.current = { depth, bugAt, hideBug };
  });

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const g = cv.getContext("2d")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let view = viewFor(window.innerWidth, window.innerHeight);
    let world: Painted = paintWorld(view.w);
    const targetY = () => bugY(Math.min(MAX_DEPTH_M, props.current.depth));
    let to = targetY();
    let from = to;
    let y = to;
    let t0 = 0;
    let dur = 1;
    let at = props.current.bugAt;
    let ghosts: { x: number; y: number }[] = [];
    let last = 0;
    let raf = 0;

    const resize = () => {
      const v = viewFor(window.innerWidth, window.innerHeight);
      cv.width = v.w;
      cv.height = v.h;
      cv.style.width = `${v.w * v.scale}px`;
      cv.style.height = `${v.h * v.scale}px`;
      if (v.w !== view.w) world = paintWorld(v.w);
      view = v;
    };
    resize();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // 30 fps is plenty for pixels this size
      if (now - last < 32) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const motion = !still.matches;
      const p = props.current;
      const next = targetY();
      if (next !== to) {
        from = y;
        to = next;
        t0 = now;
        dur = motion ? Math.min(2100, 700 + Math.abs(to - from) * 1.6) : 1;
      }
      const prev = y;
      y = from + (to - from) * ease(Math.min(1, (now - t0) / dur));
      const speed = dt ? (y - prev) / dt : 0;
      at += (p.bugAt - at) * (motion ? Math.min(1, dt * 4) : 1);

      const { w, h } = view;
      const cx = Math.round(w / 2);
      const t = motion ? now / 1000 : 2;
      const camY = Math.max(0, Math.min(Math.floor(WORLD_H) - h, Math.round(y - h * at)));
      g.imageSmoothingEnabled = false;
      g.drawImage(world.canvas, 0, camY, w, h, 0, 0, w, h);

      g.save();
      g.translate(0, -camY);
      for (const l of world.live) if (l.y1 > camY && l.y0 < camY + h) l.draw(g, t);

      if (!p.hideBug) {
        const falling = speed > 80;
        const drift = motion && falling ? Math.round(Math.sin(y / 70) * 16) : 0;
        const stamp = (name: SpriteName, x: number, yy: number) => {
          const s = spriteCanvas(name);
          g.drawImage(s, x - s.width, Math.round(yy) - s.height, s.width * 2, s.height * 2);
        };
        if (motion && falling) {
          // catch up on every copy due since the last frame, so fast falls smear evenly
          let lastY = ghosts.at(-1)?.y ?? prev - GHOST_GAP;
          while (y - lastY >= GHOST_GAP * 2) {
            lastY += GHOST_GAP;
            ghosts.push({ x: cx + Math.round(Math.sin(lastY / 70) * 16), y: lastY });
          }
          ghosts = ghosts.slice(-GHOSTS);
        } else if (ghosts.length) ghosts.shift();
        for (const q of ghosts) stamp("mothDive", q.x, q.y);
        const flap: SpriteName[] = ["moth0", "moth1", "moth2", "moth1"];
        const hover = motion && !falling ? Math.round(Math.sin(t * 2.2) * 3) : 0;
        stamp(falling ? "mothDive" : motion ? flap[Math.floor(t * 11) % 4] : "moth1", cx + drift, y + hover);
      }
      g.restore();
    };
    raf = requestAnimationFrame(frame);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" data-testid="world" className="world" />;
}
