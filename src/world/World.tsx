"use client";

import { useEffect, useRef } from "react";
import { MAX_DEPTH_M } from "@/src/config/game";
import { bugY, DEPTH_PX, PERCH_Y, SKY, viewFor, WORLD_H, zoneTop, type View } from "./layout";
import { paintWorld, type World as Painted } from "./paint";
import { C } from "./palette";
import { drawSprite, spriteCanvas, spriteSize, type SpriteName } from "./sprites";

type Mover = { art: SpriteName; x: number; y: number; vx: number; bob: number; ph: number; zone: number };

const LOCALS: SpriteName[][] = [
  ["cursor", "mail", "cookie", "cursor", "mail"],
  ["daemon0", "daemon0", "bit1", "daemon0"],
  ["bit0", "bit1", "gc", "bit0", "bit1", "bit1", "bit0"],
  ["electron", "bit1", "electron", "electron"],
  ["electron", "electron", "electron", "electron", "electron"],
];

function makeMovers(w: number): Mover[] {
  const out: Mover[] = [];
  LOCALS.forEach((arts, z) => {
    const y0 = zoneTop(z) + 50;
    const y1 = (z < 4 ? zoneTop(z + 1) : DEPTH_PX) - 20;
    const n = Math.max(arts.length, Math.round((y1 - y0) / 62));
    for (let i = 0; i < n; i++) {
      const art = arts[i % arts.length];
      const dir = i % 2 ? 1 : -1;
      out.push({ art, x: ((i * 97 + z * 31) % (w + 40)) - 20, y: y0 + ((i + 0.5) / n) * (y1 - y0), vx: dir * (art === "electron" ? 38 : art === "gc" ? 7 : 6 + ((i * 7) % 9)), bob: art === "gc" ? 0 : 3, ph: i * 1.7, zone: z });
    }
  });
  return out;
}

/** Soft-edged darkness with a dithered pool of light, drawn once and moved with the bug. */
function makeLamp(v: View): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = v.w * 2;
  cv.height = v.h * 2;
  const g = cv.getContext("2d")!;
  const img = g.createImageData(cv.width, cv.height);
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const rad = Math.min(v.w, v.h) * 0.62;
  for (let y = 0; y < cv.height; y++)
    for (let x = 0; x < cv.width; x++) {
      const d = Math.hypot(x - v.w, (y - v.h) * 1.1) / rad;
      const t = Math.max(0, Math.min(1, (d - 0.35) / 0.9)) * 4;
      const step = Math.floor(t) + (t % 1 > B[(y & 3) * 4 + (x & 3)] / 16 ? 1 : 0);
      const i = (y * cv.width + x) * 4;
      img.data[i] = 10;
      img.data[i + 1] = 6;
      img.data[i + 2] = 20;
      img.data[i + 3] = Math.round((step / 4) * 255);
    }
  g.putImageData(img, 0, 0);
  return cv;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export type WorldProps = {
  depth: number;
  /** Perched on the monitor (title screen) instead of inside. */
  perched?: boolean;
  /** Where the bug sits, as a fraction of the window height. */
  bugAt?: number;
  hideBug?: boolean;
};

/** The whole game world: one tall painting, a camera, a bug with a lamp, and the locals. */
export function World({ depth, perched = false, bugAt = 0.27, hideBug = false }: WorldProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const props = useRef({ depth, perched, bugAt, hideBug });
  useEffect(() => {
    props.current = { depth, perched, bugAt, hideBug };
  });

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const g = cv.getContext("2d")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let view = viewFor(window.innerWidth, window.innerHeight);
    let world: Painted = paintWorld(view.w);
    let lamp = makeLamp(view);
    let movers = makeMovers(view.w);
    const targetY = () => (props.current.perched ? PERCH_Y : bugY(Math.min(MAX_DEPTH_M, props.current.depth)));
    let to = targetY();
    let from = to;
    let y = to;
    let t0 = 0;
    let dur = 1;
    let at = props.current.perched ? 0.42 : props.current.bugAt;
    let trail: { x: number; y: number; life: number }[] = [];
    let last = 0;
    let raf = 0;

    const resize = () => {
      const v = viewFor(window.innerWidth, window.innerHeight);
      cv.width = v.w;
      cv.height = v.h;
      cv.style.width = `${v.w * v.scale}px`;
      cv.style.height = `${v.h * v.scale}px`;
      if (v.w !== view.w) {
        world = paintWorld(v.w);
        movers = makeMovers(v.w);
      }
      if (v.w !== view.w || v.h !== view.h) lamp = makeLamp(v);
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
        dur = motion ? Math.min(2100, 700 + Math.abs(to - from) * 3.2) : 1;
      }
      const k = Math.min(1, (now - t0) / dur);
      const prev = y;
      y = from + (to - from) * ease(k);
      const speed = dt ? (y - prev) / dt : 0;
      const wantAt = p.perched ? 0.42 : p.bugAt;
      at += (wantAt - at) * (motion ? Math.min(1, dt * 4) : 1);

      const { w, h } = view;
      const cx = Math.round(w / 2);
      const t = now / 1000;
      const hover = motion && !p.perched ? Math.round(Math.sin(t * 2.2) * 2) : 0;
      const camY = Math.max(-SKY, Math.min(WORLD_H - SKY - h, Math.round(y - h * at)));
      g.imageSmoothingEnabled = false;
      g.drawImage(world.canvas, 0, camY + SKY, w, h, 0, 0, w, h);

      // pulses running down the copper
      for (let i = 0; i < world.traces.length; i += 3) {
        const tr = world.traces[i];
        if (tr.y1 < camY || tr.y0 > camY + h) continue;
        const len = tr.y1 - tr.y0;
        const yy = tr.y0 + ((motion ? t * 70 : 20) + i * 37) % (len + 60);
        if (yy > tr.y1 - 4) continue;
        g.fillStyle = C.white;
        g.fillRect(tr.x, Math.round(yy - camY), 2, 4);
      }

      for (const m of movers) {
        if (motion) {
          m.x += m.vx * dt * (m.art === "electron" ? 1.4 : 1);
          if (m.x > w + 24) m.x = -20;
          if (m.x < -24) m.x = w + 20;
        }
        const my = Math.round(m.y + (motion ? Math.sin(t * 1.3 + m.ph) * m.bob : 0) - camY);
        if (my < -20 || my > h + 20) continue;
        const art = m.art === "daemon0" && motion && (t + m.ph) % 3.1 < 0.15 ? "daemon1" : m.art;
        if (m.art === "electron") {
          g.fillStyle = "rgba(143,214,232,.45)";
          g.fillRect(Math.round(m.x) + (m.vx > 0 ? -10 : 5), my + 2, 10, 1);
        }
        if (art === "gc") {
          g.fillStyle = C.ink;
          g.fillRect(0, my + 13, w, 1);
        }
        drawSprite(g, art, m.x, my, m.vx < 0 && art !== "bit1" && art !== "bit0");
      }

      const bx = cx;
      const by = Math.round(y - camY) + hover;
      const dark = Math.max(0, Math.min(1, (y - zoneTop(1) + 60) / (DEPTH_PX - zoneTop(1)))) * 0.82;
      if (dark > 0) {
        g.globalAlpha = dark;
        g.drawImage(lamp, bx - w, by - h);
        g.globalAlpha = 1;
      }

      if (!p.hideBug) {
        const falling = speed > 40;
        const rising = speed < -40;
        if (motion && (falling || rising)) for (let i = 0; i < 2; i++) trail.push({ x: bx + (Math.random() - 0.5) * 18, y: y - 8, life: 0.5 + Math.random() * 0.4 });
        trail = trail.filter((q) => (q.life -= dt) > 0);
        for (const q of trail) {
          g.fillStyle = q.life > 0.5 ? C.yellow : C.cream;
          g.fillRect(Math.round(q.x), Math.round(q.y - camY), q.life > 0.4 ? 2 : 1, q.life > 0.4 ? 2 : 1);
        }
        const flap: SpriteName[] = ["moth0", "moth1", "moth2", "moth1"];
        const idle = p.perched ? (motion && t % 4 < 0.5 ? flap[Math.floor(t * 12) % 4] : "moth1") : motion ? flap[Math.floor(t * 11) % 4] : "moth1";
        const name: SpriteName = falling ? "mothDive" : idle;
        const s = spriteCanvas(name);
        g.drawImage(s, bx - (spriteSize(name).w >> 1), by - (spriteSize(name).h >> 1));
      }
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
