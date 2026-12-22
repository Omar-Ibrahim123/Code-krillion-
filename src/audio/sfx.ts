/**
 * Original chip-style effects made with Web Audio (no samples). Every sound is under 1.5 s, goes
 * through one low-pass filter whose cutoff drops with depth (deeper = more muffled), then a master gain.
 * Nothing plays before unlock(), which the UI calls on the first key press or click.
 */

import { MAX_DEPTH_M } from "@/src/config/game";

export type Sfx = "submit" | "sink" | "tier" | "pearl" | "invalid" | "zone" | "surface" | "tick" | "boot";

export type SfxOptions = { depthM?: number; depthAddedM?: number; tier?: string };

export type SfxLogEntry = { name: Sfx; muted: boolean; at: number };

declare global {
  var __gameSfx: SfxLogEntry[] | undefined;
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}

const MASTER_VOLUME = 0.45;
const STORAGE_KEY = "coredump:muted";
const MAX_LEN_S = 1.45;
const CUTOFF_SURFACE_HZ = 16000;
const CUTOFF_BOTTOM_HZ = 1800;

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

/** Cutoff falls exponentially from ~16 kHz at the top to ~1.8 kHz at the bottom. */
function cutoffForDepth(depthM: number): number {
  const up = 1 - Math.max(0, Math.min(1, depthM / MAX_DEPTH_M));
  const lo = Math.log(CUTOFF_BOTTOM_HZ);
  const hi = Math.log(CUTOFF_SURFACE_HZ);
  return Math.exp(lo + (hi - lo) * up);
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

// ---------- the sounds ----------

const NOTE = (semis: number, root = 440) => root * Math.pow(2, semis / 12);
const blip = (e: Engine, t: number, freq: number, len = 0.07, peak = 0.12, type: OscillatorType = "square") =>
  tone(e, t, { type, freq, attack: 0.002, hold: len * 0.6, release: len * 0.6, peak });
/** Notes in a row, the way old sound chips faked chords. */
const arp = (e: Engine, t: number, root: number, semis: number[], step: number, peak = 0.11) =>
  semis.forEach((s, i) => blip(e, t + i * step, NOTE(s, root), step * 1.3, peak));

function playSubmit(e: Engine, t: number): void {
  // A heavy key going down and coming back up.
  noiseBurst(e, t, { filter: "bandpass", freq: 2400, q: 0.8, dur: 0.03, attack: 0.001, release: 0.03, peak: 0.4 });
  tone(e, t, { type: "triangle", freq: 190, to: 90, glide: 0.05, attack: 0.001, release: 0.07, peak: 0.4 });
  noiseBurst(e, t + 0.08, { filter: "bandpass", freq: 3600, q: 1, dur: 0.02, attack: 0.001, release: 0.02, peak: 0.16 });
}

function playSink(e: Engine, t: number, depthAddedM: number): void {
  // Stepped fall: each step is a window going past. Bigger drops fall longer.
  const k = Math.max(0, Math.min(1, depthAddedM / 1800));
  const steps = 5 + Math.round(13 * k);
  for (let i = 0; i < steps; i++) blip(e, t + i * 0.055, NOTE(-i * 1.5, 620), 0.045, 0.07);
  const dur = steps * 0.055;
  noiseBurst(e, t, { filter: "bandpass", freq: 1500, to: 260, q: 1.2, dur, attack: 0.04, hold: dur * 0.4, release: dur * 0.5, peak: 0.12 });
  tone(e, t + dur, { type: "triangle", freq: 130, to: 50, glide: 0.12, attack: 0.002, release: 0.2, peak: 0.45 });
}

function playTier(e: Engine, t: number, tier: string | undefined): void {
  switch (tier) {
    case "pearl":
      return playPearl(e, t);
    case "surfaced":
      return playSurface(e, t);
    case "uncommon":
      return arp(e, t, 523.25, [0, 7], 0.09);
    case "rare":
      return arp(e, t, 523.25, [0, 4, 7, 12], 0.075);
    case "deep":
      return arp(e, t, 392, [0, 3, 7, 10, 15, 19], 0.07, 0.12);
    case "unique":
      arp(e, t, 523.25, [0, 4, 7, 12, 16, 19, 24], 0.06, 0.12);
      return arp(e, t + 0.45, 1046.5, [0, 7, 12, 7, 12, 19], 0.06, 0.06);
    default:
      return blip(e, t, 440, 0.09, 0.09);
  }
}

function playPearl(e: Engine, t: number): void {
  // Secret found.
  arp(e, t, 659.25, [0, 4, 7, 11, 12, 16, 19, 23], 0.075, 0.13);
  [0, 7, 12].forEach((s) => tone(e, t + 0.62, { type: "triangle", freq: NOTE(s, 659.25), attack: 0.01, hold: 0.2, release: 0.5, peak: 0.13 }));
}

function playInvalid(e: Engine, t: number): void {
  blip(e, t, 155, 0.09, 0.2);
  blip(e, t + 0.12, 116, 0.16, 0.2);
}

function playZone(e: Engine, t: number): void {
  // The picture tears: a burst of wrong data, then something heavy settling.
  for (let i = 0; i < 14; i++) blip(e, t + i * 0.028, 110 * Math.pow(2, Math.floor(Math.random() * 10) / 2), 0.022, 0.09);
  noiseBurst(e, t, { filter: "lowpass", freq: 900, to: 120, dur: 0.45, attack: 0.002, release: 0.42, peak: 0.6 });
  tone(e, t, { type: "square", freq: 90, to: 36, glide: 0.3, attack: 0.002, release: 0.35, peak: 0.22 });
  [0.07, 0.15, 0.26].forEach((d, i) => noiseBurst(e, t + d, { filter: "bandpass", freq: 1800 - i * 400, q: 2, dur: 0.05, attack: 0.001, release: 0.05, peak: 0.2 }));
}

function playSurface(e: Engine, t: number): void {
  blip(e, t, 330, 0.09, 0.1, "triangle");
  blip(e, t + 0.11, 247, 0.16, 0.1, "triangle");
}

/** The self-test beep, then the disk waking up. */
function playBoot(e: Engine, t: number): void {
  blip(e, t, 988, 0.12, 0.12);
  [0.24, 0.29, 0.37, 0.4, 0.49].forEach((d) => noiseBurst(e, t + d, { filter: "bandpass", freq: 1300, q: 3, dur: 0.025, attack: 0.001, release: 0.025, peak: 0.22 }));
}

function playTick(e: Engine, t: number): void {
  blip(e, t, 880, 0.03, 0.07);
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
    const log = (globalThis.__gameSfx = globalThis.__gameSfx ?? []);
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
          return playZone(e, t + 0.5);
        case "surface":
          return playSurface(e, t);
        case "tick":
          return playTick(e, t);
        case "boot":
          return playBoot(e, t);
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
