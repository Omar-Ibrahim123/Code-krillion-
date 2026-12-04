/**
 * Original Web Audio synth effects (no samples). Every sound is under 1.5 s, goes through one
 * low-pass filter whose cutoff drops with depth (deeper = more muffled), then a 0.6 master gain.
 * Nothing plays before unlock(), which the UI calls on the first Dive press.
 */

import { lightForDepth } from "../light";

export type Sfx = "submit" | "sink" | "tier" | "pearl" | "invalid" | "zone" | "surface" | "tick";

export type SfxOptions = { depthM?: number; depthAddedM?: number; tier?: string };

export type SfxLogEntry = { name: Sfx; muted: boolean; at: number };

declare global {
  // eslint-disable-next-line no-var
  var __trenchSfx: SfxLogEntry[] | undefined;
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}

const MASTER_VOLUME = 0.6;
const STORAGE_KEY = "trench:muted";
const MAX_LEN_S = 1.45;
const CUTOFF_SURFACE_HZ = 16000;
const CUTOFF_BOTTOM_HZ = 900;

type Engine = { ctx: AudioContext; master: GainNode; filter: BiquadFilterNode; noise: AudioBuffer };

let engine: Engine | null = null;
let unlocked = false;
let muted: boolean | null = null;
let lastDepthM = 0;
const listeners = new Set<(muted: boolean) => void>();

function loadMuted(): boolean {
  if (muted !== null) return muted;
  let stored = false;
  try {
    stored = typeof window !== "undefined" && window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    stored = false;
  }
  muted = stored;
  return stored;
}

function createEngine(): Engine | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? window.webkitAudioContext;
  if (!Ctor) return null;
  try {
    const ctx = new Ctor();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 0.7;
    filter.frequency.value = CUTOFF_SURFACE_HZ;
    const master = ctx.createGain();
    master.gain.value = loadMuted() ? 0 : MASTER_VOLUME;
    filter.connect(master).connect(ctx.destination);
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return { ctx, master, filter, noise };
  } catch {
    return null;
  }
}

/** Cutoff falls exponentially with the light: ~16 kHz at the surface, ~1 kHz at the bottom. */
function cutoffForDepth(depthM: number): number {
  const light = lightForDepth(depthM);
  const lo = Math.log(CUTOFF_BOTTOM_HZ);
  const hi = Math.log(CUTOFF_SURFACE_HZ);
  return Math.exp(lo + (hi - lo) * Math.pow(light, 0.8));
}

// ---------- building blocks ----------

type Env = { attack: number; hold?: number; release: number; peak: number };

function envGain(e: Engine, t0: number, env: Env): GainNode {
  const g = e.ctx.createGain();
  const end = t0 + env.attack + (env.hold ?? 0) + env.release;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, env.peak), t0 + env.attack);
  if (env.hold) g.gain.setValueAtTime(env.peak, t0 + env.attack + env.hold);
  g.gain.exponentialRampToValueAtTime(0.0001, Math.min(end, t0 + MAX_LEN_S));
  g.connect(e.filter);
  return g;
}

function tone(
  e: Engine,
  t0: number,
  opts: { type?: OscillatorType; freq: number; to?: number; glide?: number; detune?: number } & Env,
): void {
  const osc = e.ctx.createOscillator();
  osc.type = opts.type ?? "sine";
  osc.frequency.setValueAtTime(opts.freq, t0);
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t0 + (opts.glide ?? opts.attack + opts.release));
  if (opts.detune) osc.detune.value = opts.detune;
  osc.connect(envGain(e, t0, opts));
  const stop = Math.min(t0 + opts.attack + (opts.hold ?? 0) + opts.release + 0.02, t0 + MAX_LEN_S);
  osc.start(t0);
  osc.stop(stop);
}

function noiseBurst(
  e: Engine,
  t0: number,
  opts: { filter: BiquadFilterType; freq: number; to?: number; q?: number; dur: number } & Env,
): void {
  const src = e.ctx.createBufferSource();
  src.buffer = e.noise;
  src.loop = true;
  const bp = e.ctx.createBiquadFilter();
  bp.type = opts.filter;
  bp.Q.value = opts.q ?? 1;
  bp.frequency.setValueAtTime(opts.freq, t0);
  if (opts.to) bp.frequency.exponentialRampToValueAtTime(opts.to, t0 + opts.dur);
  src.connect(bp).connect(envGain(e, t0, opts));
  src.start(t0, Math.random() * 0.5);
  src.stop(Math.min(t0 + opts.dur + 0.02, t0 + MAX_LEN_S));
}

function bubble(e: Engine, t0: number, base: number, peak = 0.12): void {
  tone(e, t0, { freq: base, to: base * 2.4, glide: 0.07, attack: 0.004, release: 0.09, peak });
}

// ---------- the sounds ----------

const NOTE = (semis: number, root = 440) => root * Math.pow(2, semis / 12);

function playSubmit(e: Engine, t: number): void {
  // Sonar ping with a faint echo.
  tone(e, t, { freq: 1320, to: 1240, glide: 0.6, attack: 0.006, release: 0.75, peak: 0.32 });
  tone(e, t, { freq: 2640, attack: 0.004, release: 0.18, peak: 0.05 });
  tone(e, t + 0.32, { freq: 1300, to: 1230, glide: 0.5, attack: 0.01, release: 0.55, peak: 0.08 });
}

function playSink(e: Engine, t: number, depthAddedM: number): void {
  // Bubbly descending whoosh; longer for bigger drops (max 1,800 m per prompt).
  const k = Math.max(0, Math.min(1, depthAddedM / 1800));
  const dur = 0.45 + 0.9 * k;
  noiseBurst(e, t, { filter: "bandpass", freq: 1800, to: 180, q: 1.4, dur, attack: 0.05, hold: dur * 0.3, release: dur * 0.6, peak: 0.22 });
  tone(e, t, { type: "sine", freq: 220, to: 70, glide: dur, attack: 0.04, hold: dur * 0.2, release: dur * 0.7, peak: 0.12 });
  const bubbles = 3 + Math.round(7 * k);
  for (let i = 0; i < bubbles; i++) {
    const at = t + (i / bubbles) * dur * 0.85 + Math.random() * 0.04;
    bubble(e, at, 380 + Math.random() * 520 - i * 18, 0.06 + Math.random() * 0.05);
  }
}

function playTier(e: Engine, t: number, tier: string | undefined): void {
  switch (tier) {
    case "pearl":
      playPearl(e, t);
      return;
    case "surfaced":
      playSurface(e, t);
      return;
    case "uncommon":
      tone(e, t, { freq: NOTE(3, 660), attack: 0.006, release: 0.18, peak: 0.14 });
      tone(e, t + 0.09, { freq: NOTE(7, 660), attack: 0.006, release: 0.28, peak: 0.14 });
      return;
    case "rare":
      [0, 4, 7].forEach((s, i) =>
        tone(e, t + i * 0.08, { type: "triangle", freq: NOTE(s, 587.33), attack: 0.008, release: 0.42, peak: 0.16 }),
      );
      return;
    case "deep":
      [0, 3, 7, 10].forEach((s, i) =>
        tone(e, t + i * 0.07, { type: "triangle", freq: NOTE(s, 392), detune: i % 2 ? 6 : -6, attack: 0.02, hold: 0.1, release: 0.7, peak: 0.13 }),
      );
      tone(e, t, { freq: 98, attack: 0.03, release: 0.8, peak: 0.12 });
      return;
    case "unique":
      // Shimmering chord: detuned pairs, staggered, with a soft high sparkle.
      [0, 4, 7, 11, 14].forEach((s, i) => {
        const f = NOTE(s, 523.25);
        tone(e, t + i * 0.05, { freq: f, detune: -7, attack: 0.03, hold: 0.25, release: 0.9, peak: 0.08 });
        tone(e, t + i * 0.05, { type: "triangle", freq: f, detune: 7, attack: 0.03, hold: 0.25, release: 0.9, peak: 0.06 });
      });
      for (let i = 0; i < 5; i++) tone(e, t + 0.15 + i * 0.11, { freq: NOTE(24 + (i % 3) * 4, 523.25), attack: 0.004, release: 0.2, peak: 0.03 });
      return;
    case "common":
    default:
      tone(e, t, { freq: 660, attack: 0.005, release: 0.16, peak: 0.12 });
  }
}

function playPearl(e: Engine, t: number): void {
  // Bright bell: inharmonic partials, two strikes.
  const strike = (at: number, f: number, peak: number) => {
    tone(e, at, { freq: f, attack: 0.003, release: 1.1, peak });
    tone(e, at, { freq: f * 2.76, attack: 0.002, release: 0.5, peak: peak * 0.35 });
    tone(e, at, { freq: f * 5.4, attack: 0.002, release: 0.22, peak: peak * 0.15 });
  };
  strike(t, 1567.98, 0.2);
  strike(t + 0.14, 2093, 0.16);
}

function playInvalid(e: Engine, t: number): void {
  // Low muffled thud.
  tone(e, t, { freq: 120, to: 48, glide: 0.22, attack: 0.004, release: 0.3, peak: 0.5 });
  noiseBurst(e, t, { filter: "lowpass", freq: 400, dur: 0.12, attack: 0.002, release: 0.1, peak: 0.18 });
}

function playZone(e: Engine, t: number): void {
  // Deep swell: detuned low saws through a rising-then-falling filter.
  const lp = e.ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.Q.value = 3;
  lp.frequency.setValueAtTime(120, t);
  lp.frequency.exponentialRampToValueAtTime(900, t + 0.55);
  lp.frequency.exponentialRampToValueAtTime(140, t + 1.35);
  const g = envGain(e, t, { attack: 0.5, hold: 0.15, release: 0.75, peak: 0.24 });
  lp.connect(g);
  [55, 55.6, 82.4].forEach((f) => {
    const osc = e.ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.value = f;
    osc.connect(lp);
    osc.start(t);
    osc.stop(t + 1.42);
  });
}

function playSurface(e: Engine, t: number): void {
  // Soft bubble pops rising up.
  bubble(e, t, 300, 0.16);
  bubble(e, t + 0.09, 420, 0.12);
  bubble(e, t + 0.2, 560, 0.09);
}

function playTick(e: Engine, t: number): void {
  noiseBurst(e, t, { filter: "highpass", freq: 3200, dur: 0.025, attack: 0.001, release: 0.02, peak: 0.05 });
  tone(e, t, { type: "square", freq: 1900, attack: 0.001, release: 0.02, peak: 0.012 });
}

// ---------- public API ----------

function emit(): void {
  const m = loadMuted();
  listeners.forEach((fn) => fn(m));
}

export const sfx = {
  /** Create/resume the AudioContext. Call from a user gesture (the first Dive press). */
  unlock(): void {
    if (typeof window === "undefined") return;
    if (!engine) engine = createEngine();
    if (!engine) return;
    unlocked = true;
    if (engine.ctx.state === "suspended") void engine.ctx.resume().catch(() => {});
  },

  play(name: Sfx, opts: SfxOptions = {}): void {
    const isMuted = loadMuted();
    const log = (globalThis.__trenchSfx = globalThis.__trenchSfx ?? []);
    log.push({ name, muted: isMuted, at: Date.now() });
    if (log.length > 200) log.splice(0, log.length - 200);

    if (typeof opts.depthM === "number" && Number.isFinite(opts.depthM)) lastDepthM = opts.depthM;
    if (isMuted || !unlocked || !engine) return;
    const e = engine;
    // Sounds scheduled while the context is still resuming play as soon as it runs.
    if (e.ctx.state === "suspended") void e.ctx.resume().catch(() => {});

    const t = e.ctx.currentTime + 0.01;
    e.filter.frequency.cancelScheduledValues(t);
    e.filter.frequency.setTargetAtTime(cutoffForDepth(lastDepthM), e.ctx.currentTime, 0.02);

    try {
      switch (name) {
        case "submit":
          return playSubmit(e, t);
        case "sink":
          return playSink(e, t, opts.depthAddedM ?? 600);
        case "tier":
          return playTier(e, t, opts.tier);
        case "pearl":
          return playPearl(e, t);
        case "invalid":
          return playInvalid(e, t);
        case "zone":
          return playZone(e, t);
        case "surface":
          return playSurface(e, t);
        case "tick":
          return playTick(e, t);
      }
    } catch {
      // Audio is decoration; never let it break the game.
    }
  },

  setMuted(m: boolean): void {
    loadMuted();
    if (muted === m) return;
    muted = m;
    try {
      window.localStorage.setItem(STORAGE_KEY, m ? "1" : "0");
    } catch {
      // storage blocked: keep the in-memory value
    }
    if (engine) {
      const now = engine.ctx.currentTime;
      engine.master.gain.cancelScheduledValues(now);
      engine.master.gain.setTargetAtTime(m ? 0 : MASTER_VOLUME, now, 0.03);
    }
    emit();
  },

  isMuted(): boolean {
    return loadMuted();
  },

  subscribe(fn: (muted: boolean) => void): () => void {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
};
