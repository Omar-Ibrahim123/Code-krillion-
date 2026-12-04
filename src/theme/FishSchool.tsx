"use client";

import { useEffect, useMemo, useRef, type ReactElement } from "react";
import type { Zone } from "@/src/config/game";
import { ZoneCreature } from "./creatures";
import { GlowFish, Lanternfish, ReefFish } from "./creatures/fish";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

type Kind = "reef" | "glow" | "lantern" | "companion";

type FishSpec = {
  kind: Kind;
  color: string;
  accent?: string;
  size: number;
  /** Cruise speed, px/s. */
  speed: number;
  /** Vertical sine amplitude (px) and frequency (Hz). */
  amp: number;
  freq: number;
  phase: number;
  /** Start position as a fraction of the window. */
  x0: number;
  y0: number;
  dir: 1 | -1;
  opacity: number;
  /** Seconds between spontaneous turns. */
  turnEvery: number;
};

type Palette = { kind: Kind; colors: readonly { color: string; accent?: string }[]; size: [number, number]; speed: [number, number]; opacity: number };

const ZONE_SCHOOL: Record<Zone, { count: number; palettes: readonly Palette[]; companion: boolean }> = {
  shallows: {
    count: 12,
    companion: false,
    palettes: [
      {
        kind: "reef",
        colors: [
          { color: "#e3a03f" },
          { color: "#4fbfae" },
          { color: "#e46f7e" },
          { color: "#3f93b5" },
          { color: "#e3a03f", accent: "#fff1cf" },
          { color: "#4fbfae", accent: "#d8fff7" },
        ],
        size: [26, 48],
        speed: [22, 46],
        opacity: 0.78,
      },
    ],
  },
  twilight: {
    count: 10,
    companion: false,
    palettes: [
      {
        kind: "reef",
        colors: [{ color: "#b27a35" }, { color: "#3b8d86" }, { color: "#a7505f" }, { color: "#2f6f93" }],
        size: [24, 44],
        speed: [18, 38],
        opacity: 0.62,
      },
    ],
  },
  midnight: {
    count: 8,
    companion: false,
    palettes: [
      { kind: "glow", colors: [{ color: "#16324a" }, { color: "#1d2c4f", accent: "#9b7bff" }], size: [26, 44], speed: [14, 30], opacity: 0.9 },
      { kind: "lantern", colors: [{ color: "#2fa898" }], size: [26, 38], speed: [12, 24], opacity: 0.55 },
    ],
  },
  abyssal: {
    count: 7,
    companion: true,
    palettes: [
      {
        kind: "lantern",
        colors: [{ color: "#2fc9b6" }, { color: "#8a6cf0" }, { color: "#2fc9b6", accent: "#ffd36b" }],
        size: [26, 46],
        speed: [10, 24],
        opacity: 0.8,
      },
    ],
  },
  hadal: {
    count: 6,
    companion: true,
    palettes: [
      {
        kind: "lantern",
        colors: [{ color: "#3ff2dc" }, { color: "#9b7bff" }, { color: "#3ff2dc", accent: "#ffd36b" }],
        size: [24, 42],
        speed: [8, 20],
        opacity: 0.85,
      },
    ],
  },
};

const ZONE_SEED: Record<Zone, number> = { shallows: 11, twilight: 23, midnight: 37, abyssal: 41, hadal: 53 };

/** Deterministic PRNG so the server and the client render the same school. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSchool(zone: Zone, count: number): FishSpec[] {
  const cfg = ZONE_SCHOOL[zone];
  const rand = mulberry32(ZONE_SEED[zone] * 1000 + count);
  const between = ([lo, hi]: [number, number]) => lo + rand() * (hi - lo);
  const fish: FishSpec[] = [];
  const regular = cfg.companion ? count - 1 : count;
  for (let i = 0; i < regular; i++) {
    const pal = cfg.palettes[i % cfg.palettes.length];
    const c = pal.colors[Math.floor(rand() * pal.colors.length)];
    fish.push({
      kind: pal.kind,
      color: c.color,
      accent: c.accent,
      size: Math.round(between(pal.size)),
      speed: between(pal.speed),
      amp: 6 + rand() * 18,
      freq: 0.05 + rand() * 0.12,
      phase: rand() * Math.PI * 2,
      // Keep the start positions off the centre column where the prompt sits.
      x0: i % 2 === 0 ? 0.02 + rand() * 0.26 : 0.72 + rand() * 0.24,
      y0: 0.1 + rand() * 0.82,
      dir: rand() < 0.5 ? 1 : -1,
      opacity: pal.opacity * (0.8 + rand() * 0.2),
      turnEvery: 9 + rand() * 14,
    });
  }
  if (cfg.companion) {
    fish.push({
      kind: "companion",
      color: "",
      size: 54,
      speed: 7,
      amp: 22,
      freq: 0.06,
      phase: rand() * Math.PI * 2,
      x0: 0.82,
      y0: 0.7,
      dir: -1,
      opacity: 0.85,
      turnEvery: 30,
    });
  }
  return fish;
}

function FishShape({ spec, zone }: { spec: FishSpec; zone: Zone }): ReactElement {
  switch (spec.kind) {
    case "reef":
      return <ReefFish size={spec.size} color={spec.color} accent={spec.accent} />;
    case "glow":
      return <GlowFish size={spec.size} color={spec.color} accent={spec.accent} />;
    case "lantern":
      return <Lanternfish size={spec.size} color={spec.color} accent={spec.accent} />;
    case "companion":
      return <ZoneCreature zone={zone} size={spec.size} />;
  }
}

type Sim = {
  x: number;
  baseY: number;
  y: number;
  vx: number;
  dir: 1 | -1;
  flip: number;
  sx: number;
  sy: number;
  t: number;
  nextTurn: number;
  w: number;
};

const FRAME_MS = 1000 / 60;
const MARGIN = 80;

/**
 * 6–14 original fish drifting behind the UI. Species follow the zone; they scatter away from
 * the screen centre whenever scatterKey changes. Still under reduced motion, paused when hidden.
 */
export function FishSchool({ zone, scatterKey, count }: { zone: Zone; scatterKey?: number; count?: number }) {
  const reduced = usePrefersReducedMotion();
  const n = Math.max(6, Math.min(14, Math.round(count ?? ZONE_SCHOOL[zone].count)));
  const school = useMemo(() => buildSchool(zone, n), [zone, n]);

  const els = useRef<(HTMLDivElement | null)[]>([]);
  const flips = useRef<(HTMLDivElement | null)[]>([]);
  const pendingScatter = useRef(false);
  const lastScatterKey = useRef(scatterKey);

  useEffect(() => {
    if (lastScatterKey.current === scatterKey) return;
    lastScatterKey.current = scatterKey;
    pendingScatter.current = true;
  }, [scatterKey]);

  useEffect(() => {
    if (reduced) return;
    let W = window.innerWidth;
    let H = window.innerHeight;
    const sims: Sim[] = school.map((f) => ({
      x: f.x0 * W,
      baseY: f.y0 * H,
      y: f.y0 * H,
      vx: f.speed * f.dir,
      dir: f.dir,
      flip: f.dir,
      sx: 0,
      sy: 0,
      t: 0,
      nextTurn: f.turnEvery * (0.5 + Math.random()),
      w: f.size,
    }));

    let raf = 0;
    let last = 0;
    let running = false;

    const step = (dt: number) => {
      if (pendingScatter.current) {
        pendingScatter.current = false;
        const cx = W / 2;
        const cy = H / 2;
        sims.forEach((s) => {
          let dx = s.x + s.w / 2 - cx;
          let dy = s.y - cy;
          const len = Math.hypot(dx, dy) || 1;
          dx /= len;
          dy /= len;
          const kick = 380 + Math.random() * 260;
          s.sx = dx * kick;
          s.sy = dy * kick * 0.6;
          s.dir = dx >= 0 ? 1 : -1;
          s.nextTurn = s.t + 4 + Math.random() * 6;
        });
      }
      sims.forEach((s, i) => {
        const f = school[i];
        s.t += dt;
        if (s.t >= s.nextTurn && f.kind !== "companion") {
          s.dir = s.dir === 1 ? -1 : 1;
          s.nextTurn = s.t + f.turnEvery * (0.6 + Math.random() * 0.8);
        }
        s.vx += (s.dir * f.speed - s.vx) * Math.min(1, dt * 0.9);
        s.flip += (s.dir - s.flip) * Math.min(1, dt * 5);
        const decay = Math.exp(-dt * 2.4);
        s.sx *= decay;
        s.sy *= decay;
        s.x += (s.vx + s.sx) * dt;
        s.baseY += s.sy * dt;
        s.baseY = Math.min(H * 0.95, Math.max(H * 0.05, s.baseY));
        const prevY = s.y;
        s.y = s.baseY + f.amp * Math.sin(s.t * f.freq * Math.PI * 2 + f.phase);
        if (s.x > W + MARGIN) {
          s.x = -MARGIN - s.w;
          s.baseY = H * (0.08 + Math.random() * 0.84);
        } else if (s.x < -MARGIN - s.w) {
          s.x = W + MARGIN;
          s.baseY = H * (0.08 + Math.random() * 0.84);
        }
        const vy = dt > 0 ? (s.y - prevY) / dt : 0;
        const tilt = f.kind === "companion" ? 0 : Math.max(-12, Math.min(12, (Math.atan2(vy, Math.abs(s.vx + s.sx) + 1) * 180) / Math.PI)) * Math.sign(s.flip || 1);
        const el = els.current[i];
        if (el) el.style.transform = `translate3d(${s.x.toFixed(1)}px, ${(s.y - s.w / 4).toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg)`;
        const fl = flips.current[i];
        // The jelly companion is symmetric; never mirror it.
        if (fl && !(f.kind === "companion" && zone === "hadal")) fl.style.transform = `scaleX(${s.flip.toFixed(3)})`;
      });
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < FRAME_MS - 1) return;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      step(dt);
    };
    const start = () => {
      if (running || document.hidden) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    const onResize = () => {
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      sims.forEach((s) => {
        s.x = (s.x / W) * nw;
        s.baseY = (s.baseY / H) * nh;
      });
      W = nw;
      H = nh;
    };

    start();
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("resize", onResize);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("resize", onResize);
    };
  }, [school, reduced, zone]);

  return (
    <div className="trench-fish-layer" aria-hidden="true" data-zone={zone}>
      {school.map((f, i) => (
        <div
          key={`${zone}-${i}`}
          ref={(el) => {
            els.current[i] = el;
          }}
          className="trench-fish"
          style={{ transform: `translate3d(${(f.x0 * 100).toFixed(2)}vw, ${(f.y0 * 100).toFixed(2)}vh, 0)` }}
        >
          <div
            ref={(el) => {
              flips.current[i] = el;
            }}
            className="trench-fish__flip"
            style={{ opacity: f.opacity, transform: f.kind === "companion" && zone === "hadal" ? undefined : `scaleX(${f.dir})` }}
          >
            <FishShape spec={f} zone={zone} />
          </div>
        </div>
      ))}
    </div>
  );
}
