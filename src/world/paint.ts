import { seededRandom } from "@/src/game/prng";
import { drawCentered, drawText, LINE, textWidth } from "./font";
import { BOTTOM_Y, WORLD_H, zoneTop } from "./layout";
import { C } from "./palette";
import { spriteCanvas, type SpriteName } from "./sprites";
import { CODE, FILES, PROCESSES, TERMINAL, WHISPERS } from "./text";

type G = CanvasRenderingContext2D;
type Rand = () => number;

/** A small part of the world that keeps moving. Drawn on top of the painting in world coordinates. */
export type Live = { y0: number; y1: number; draw: (g: G, t: number) => void };
export type Painted = { canvas: HTMLCanvasElement; live: Live[] };

export const R = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
const int = (r: Rand, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
const pick = <T,>(r: Rand, a: readonly T[]): T => a[Math.floor(r() * a.length)];
const art = (g: G, name: SpriteName, x: number, y: number, k = 2) => {
  const s = spriteCanvas(name);
  g.drawImage(s, Math.round(x), Math.round(y), s.width * k, s.height * k);
};
/** Cheap repeatable noise for things that flicker. */
const hash = (a: number, b: number) => {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};

// ---------------------------------------------------------------- the desktop

const bevel = (g: G, x: number, y: number, w: number, h: number, fill: string = C.win) => {
  R(g, x, y, w, h, C.ink);
  R(g, x, y, w - 1, h - 1, C.winHi);
  R(g, x + 1, y + 1, w - 2, h - 2, C.winLo);
  R(g, x + 1, y + 1, w - 3, h - 3, fill);
};

type Box = { x: number; y: number; w: number; h: number };

function win(g: G, x: number, y: number, w: number, h: number, title: string, color: string): Box {
  x = Math.round(x);
  y = Math.round(y);
  bevel(g, x, y, w, h);
  R(g, x + 3, y + 3, w - 7, 15, color);
  drawText(g, title, x + 7, y + 3, C.white);
  for (let i = 0; i < 3; i++) {
    const bx = x + w - 18 - i * 14;
    bevel(g, bx, y + 5, 12, 11);
    if (i === 0)
      for (let k = 0; k < 5; k++) {
        R(g, bx + 3 + k, y + 7 + k, 1, 1, C.ink);
        R(g, bx + 7 - k, y + 7 + k, 1, 1, C.ink);
      }
    if (i === 1) {
      R(g, bx + 3, y + 7, 6, 5, C.ink);
      R(g, bx + 4, y + 9, 4, 2, C.win);
    }
    if (i === 2) R(g, bx + 3, y + 12, 5, 1, C.ink);
  }
  return { x: x + 4, y: y + 20, w: w - 9, h: h - 25 };
}

function button(g: G, label: string, x: number, y: number, w: number, h = 18) {
  bevel(g, x, y, w, h);
  drawCentered(g, label, x + w / 2, y + (h - LINE) / 2, C.ink);
}

function icon(g: G, name: SpriteName, label: string, x: number, y: number) {
  const s = spriteCanvas(name);
  art(g, name, x + 32 - s.width, y + 26 - s.height * 2);
  const tw = textWidth(label) + 4;
  R(g, x + 32 - tw / 2, y + 30, tw, LINE, C.deskTag);
  drawCentered(g, label, x + 32, y + 30, C.white);
}

function alertBox(g: G, x: number, y: number, copies: number, lines: string[], ok: string) {
  const w = Math.max(...lines.map(textWidth)) + 66;
  for (let i = 0; i <= copies; i++) {
    const b = win(g, x + i * 9, y + i * 8, w, 84, "Error", C.red);
    if (i < copies) continue;
    art(g, "mine", b.x + 8, b.y + 8);
    lines.forEach((l, k) => drawText(g, l, b.x + 44, b.y + 6 + k * 13, C.ink));
    button(g, ok, b.x + b.w / 2 - 30, b.y + 38, 60);
  }
}

function chat(g: G, x: number, y: number, live: Live[], lines: [me: boolean, text: string][]) {
  const b = win(g, x, y, 226, 38 + lines.length * 24, "Chat", C.purple);
  R(g, b.x, b.y, b.w, b.h, C.white);
  lines.forEach(([me, text], i) => {
    const w = textWidth(text) + 10;
    const bx = me ? b.x + b.w - w - 6 : b.x + 24;
    const by = b.y + 6 + i * 24;
    R(g, bx, by, w, 18, C.ink);
    R(g, bx + 1, by + 1, w - 2, 16, me ? "#cfe0ff" : "#eae6f0");
    drawText(g, text, bx + 5, by + 2, C.ink);
    if (!me) art(g, "chip", b.x + 5, by + 2, 1);
  });
  const dy = b.y + b.h - 7;
  live.push({
    y0: dy,
    y1: dy + 4,
    draw: (l, t) => {
      for (let i = 0; i < 3; i++) R(l, b.x + 26 + i * 6, dy, 3, 3, Math.floor(t * 3) % 3 === i ? C.ink : C.greyHi);
    },
  });
}

/** Bars that never quite finish sorting themselves. */
function sorter(g: G, x: number, y: number, live: Live[]) {
  const b = win(g, x, y, 210, 118, "sorting...", C.greenDk);
  const N = 24;
  // bubble sort, remembered step by step
  const r = seededRandom("bars");
  const a = Array.from({ length: N }, (_, i) => 5 + i * 3).sort(() => r() - 0.5);
  const steps: { a: number[]; at: number; done: number }[] = [];
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N - i - 1; j++) {
      if (a[j] > a[j + 1]) [a[j], a[j + 1]] = [a[j + 1], a[j]];
      steps.push({ a: a.slice(), at: j, done: N - i });
    }
  live.push({
    y0: b.y,
    y1: b.y + b.h,
    draw: (l, t) => {
      const n = Math.floor(t * 14) % (steps.length + 40);
      const s = steps[Math.min(n, steps.length - 1)];
      R(l, b.x, b.y, b.w, b.h, C.ink);
      s.a.forEach((v, i) => R(l, b.x + 6 + i * 8, b.y + b.h - 5 - v, 6, v, n >= steps.length || i >= s.done ? C.green : i === s.at ? C.red : i === s.at + 1 ? C.yellow : C.cyan));
      drawText(l, `steps: ${n}`, b.x + 6, b.y + 3, C.white);
    },
  });
}

function mines(g: G, x: number, y: number, r: Rand) {
  const b = win(g, x, y, 153, 146, "mines", C.greyLo);
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 9; i++) {
      const cx = b.x + i * 16;
      const cy = b.y + 1 + j * 15;
      const k = r();
      if (k < 0.45) bevel(g, cx, cy, 15, 14);
      else {
        R(g, cx, cy, 15, 14, C.winHi);
        if (k > 0.94) {
          R(g, cx, cy, 15, 14, C.red);
          art(g, "mine", cx + 1, cy + 1, 1);
        } else if (k > 0.6) drawText(g, k > 0.85 ? "3" : k > 0.74 ? "2" : "1", cx + 4, cy, k > 0.85 ? C.red : k > 0.74 ? C.greenDk : C.blue);
      }
    }
}

function paintbox(g: G, x: number, y: number) {
  const b = win(g, x, y, 214, 150, "untitled.bmp", C.blue);
  [C.ink, C.red, C.orange, C.yellow, C.green, C.cyan, C.blue, C.purple, C.pink, C.white].forEach((c, i) => {
    R(g, b.x + (i % 2) * 13, b.y + Math.floor(i / 2) * 13, 12, 12, C.ink);
    R(g, b.x + 1 + (i % 2) * 13, b.y + 1 + Math.floor(i / 2) * 13, 10, 10, c);
  });
  R(g, b.x + 30, b.y, b.w - 30, b.h, C.white);
  art(g, "moth1", b.x + 66, b.y + 18, 4);
  drawText(g, "me", b.x + 104, b.y + 90, C.red);
  R(g, b.x + 100, b.y + 104, 26, 2, C.red);
}

function files(g: G, x: number, y: number) {
  const b = win(g, x, y, 236, 118, "homework", C.greyLo);
  R(g, b.x, b.y, b.w, b.h, C.white);
  ["essay", "essay_2", "essay_FIN"].forEach((n, i) => {
    art(g, "folder", b.x + 20 + i * 74, b.y + 12);
    drawCentered(g, n, b.x + 38 + i * 74, b.y + 38, C.ink);
  });
  drawText(g, "3 objects, 0 finished", b.x + 6, b.y + b.h - 18, C.greyLo);
}

function copying(g: G, x: number, y: number, live: Live[]) {
  const b = win(g, x, y, 250, 82, "Copying", C.blue);
  drawText(g, "cat_pictures.zip", b.x + 8, b.y + 4, C.ink);
  R(g, b.x + 8, b.y + 20, b.w - 16, 14, C.ink);
  R(g, b.x + 9, b.y + 21, b.w - 18, 12, C.white);
  live.push({
    y0: b.y + 20,
    y1: b.y + 54,
    draw: (l, t) => {
      const n = Math.floor(t * 1.5) % 24;
      for (let i = 0; i < n; i++) R(l, b.x + 11 + i * 9, b.y + 23, 7, 8, C.blue);
      R(l, b.x + 8, b.y + 38, b.w - 16, 14, C.win);
      drawText(l, n > 20 ? "99 years remaining" : `${24 - n} seconds remaining`, b.x + 8, b.y + 38, C.ink);
    },
  });
}

function sticky(g: G, x: number, y: number, title: string, lines: string[]) {
  const b = win(g, x, y, Math.max(...lines.map(textWidth)) + 28, 34 + lines.length * LINE, title, C.winDk);
  R(g, b.x, b.y, b.w, b.h, C.white);
  lines.forEach((l, i) => drawText(g, l, b.x + 6, b.y + 4 + i * LINE, C.ink));
}

function paintDesktop(g: G, w: number, y0: number, y1: number, live: Live[]) {
  R(g, 0, y0, w, y1 - y0, C.desk);
  for (let y = y0, k = 0; y < y1; y += 4, k++) for (let x = (k & 1) * 4; x < w; x += 8) R(g, x, y, 2, 2, C.deskDot);
  const r = seededRandom("desk");
  const right = (width: number, gap: number) => w - width - gap;
  const icons: [SpriteName, string][] = [["bin", "Trash"], ["folder", "homework"], ["duck", "duck.exe"], ["mine", "mines"], ["folder", "FINAL_v7"], ["folder", "memes"], ["chip", "ai.exe"], ["folder", "FINAL_v8"], ["duck", "duck(1)"], ["folder", "old"], ["folder", "older"], ["bin", "Trash 2"], ["mine", "do not"], ["folder", "FINAL_v9"], ["chip", "ai2.exe"], ["duck", "quack"]];
  if (w >= 360) icons.forEach(([s, n], i) => icon(g, s, n, 14, y0 + 14 + i * 74));
  chat(g, right(226, 18), y0 + 18, live, [[true, "is my code good?"], [false, "It compiles!"], [true, "is it GOOD"], [false, "It compiles."]]);
  sorter(g, right(210, 14), y0 + 200, live);
  alertBox(g, 96, y0 + 260, 6, ["Task failed", "successfully."], "OK");
  paintbox(g, right(214, 40), y0 + 400);
  copying(g, 104, y0 + 470, live);
  mines(g, 130, y0 + 610, r);
  files(g, right(236, 16), y0 + 590);
  alertBox(g, right(260, 60), y0 + 690, 7, ["Are you sure you", "want to be sure?"], "Yes?");
  chat(g, 96, y0 + 800, live, [[true, "fix my bug"], [false, "Done! Now 2 bugs."], [true, "fix both"], [false, "Done! Now 5."]]);
  sticky(g, right(200, 30), y0 + 880, "todo.txt", ["1. start homework", "2. see 1"]);
  alertBox(g, 200, y0 + 980, 9, ["Too many errors", "to show errors."], "OK");
  sticky(g, right(230, 24), y0 + 1000, "readme.txt", ["if you can read this", "you are falling too", "slowly"]);
  mines(g, right(153, 70), y0 + 1110, r);
}

// ---------------------------------------------------------------- the editor

const KEYWORD = /^(import|def|for|in|if|return|class|while|is|not|else)$/;

function codeColor(tok: string, prev: string): string {
  if (tok[0] === "#") return C.comment;
  if (tok[0] === '"') return C.string;
  if (/^\d/.test(tok) || /^(self|None|True|False)$/.test(tok)) return C.orange;
  if (/^(len|range|print)$/.test(tok)) return C.cyan;
  if (KEYWORD.test(tok)) return C.pink;
  if (prev === "def" || prev === "class") return C.yellow;
  return /\w/.test(tok) ? C.code : C.editSoft;
}

function paintEditor(g: G, w: number, y0: number, y1: number, live: Live[]) {
  const tree = w >= 520 ? 120 : 0;
  const map = w >= 600 ? 58 : 0;
  R(g, 0, y0, w, y1 - y0, C.edit);
  const x0 = tree + 42;
  for (let i = 0, y = y0 + 4; y < y1; i++, y += LINE) {
    const s = CODE[i % CODE.length];
    const n = String(i + 1);
    drawText(g, n, tree + 32 - textWidth(n), y, C.editDim);
    let x = x0;
    let prev = "";
    for (const tok of s.match(/#.*|"[^"]*"|[A-Za-z_]\w*|\d+|\s+|[^\w\s]/g) ?? []) {
      if (tok.trim()) {
        drawText(g, tok, x, y, codeColor(tok, prev));
        prev = tok;
      }
      x += textWidth(tok);
    }
    if (/bug is here|ask why|hope it's/.test(s)) {
      const a = x0 + textWidth(s.slice(0, s.length - s.trimStart().length));
      const b = x0 + textWidth(s.split("#")[0].trimEnd());
      for (let k = a; k < b; k++) R(g, k, y + 13 + ((k >> 1) & 1), 1, 1, C.red);
    }
    if (i % 23 === 7) {
      const cx = x + 2;
      live.push({ y0: y, y1: y + 13, draw: (l, t) => t % 1.1 < 0.6 && R(l, cx, y, 6, 13, C.white) });
    }
  }
  if (tree) {
    R(g, 0, y0, tree, y1 - y0, C.editDk);
    R(g, tree, y0, 1, y1 - y0, C.ink);
    for (let i = 0, y = y0 + 66; y < y1 - 8; i++, y += 15) {
      const [d, name] = FILES[i % FILES.length];
      if (i === 3) R(g, 0, y - 1, tree, 15, C.editLine);
      drawText(g, name, 8 + d * 14, y, i === 3 ? C.yellow : d ? C.editSoft : C.white);
    }
  }
  if (map) {
    R(g, w - map, y0, map, y1 - y0, "#191732");
    for (let i = 0, y = y0 + 4; y < y1 - 2; i++, y += 3) {
      const s = CODE[i % CODE.length];
      const ind = s.length - s.trimStart().length;
      if (s.trim()) R(g, w - map + 4 + ind, y, Math.min(50 - ind, s.trim().length), 1, [C.editSoft, C.pink, C.comment, C.yellow][i % 4]);
    }
  }
}

// ---------------------------------------------------------------- the terminal

function paintTerminal(g: G, w: number, y0: number, y1: number, live: Live[]) {
  R(g, 0, y0, w, y1 - y0, C.term);
  for (let y = y0; y < y1; y += 2) R(g, 0, y, w, 1, C.termLine);
  const side = w >= 600 ? 234 : 0;
  for (let i = 0, y = y0 + 6; y < y1; i++, y += LINE) {
    const s = TERMINAL[i % TERMINAL.length];
    if (s[0] === "$") {
      drawText(g, "bug@core", 12, y, C.cyan);
      drawText(g, "~", 72, y, C.pink);
      drawText(g, s, 86, y, C.termText);
      if (i % 5 === 0) {
        const cx = 88 + textWidth(s);
        live.push({ y0: y, y1: y + 13, draw: (l, t) => t % 1 < 0.5 && R(l, cx, y, 7, 13, C.green) });
      }
    } else drawText(g, s, 12, y, /nan|9999|reject|undo|FAIL|not found/.test(s) ? C.red : /loss|\[|\\|\/|ok|_|\|/.test(s) ? C.green : C.termDim);
  }
  if (!side) return;
  const x = w - side;
  R(g, x, y0, side, y1 - y0, C.term);
  for (let y = y0; y < y1; y += 2) R(g, x, y, side, 1, C.termLine);
  R(g, x, y0, 1, y1 - y0, C.termDim);
  // a task monitor, over and over, because nobody closed the last one
  for (let top = y0 + 64, k = 0; top < y1; top += 262, k++) {
    drawText(g, "CPU", x + 14, top, C.yellow);
    for (let i = 0; i < 4; i++) drawText(g, String(i), x + 14, top + 16 + i * LINE, C.cyan);
    live.push({
      y0: top + 16,
      y1: top + 72,
      draw: (l, t) => {
        const step = Math.floor(t * 4);
        for (let i = 0; i < 4; i++) {
          const v = 4 + Math.floor(12 * hash(i + k * 7, step >> 2) + 8 * hash(i + k * 7 + 50, step));
          for (let n = 0; n < 24; n++) R(l, x + 28 + n * 7, top + 19 + i * LINE, 5, 8, n >= v ? C.termOff : n > 18 ? C.red : n > 12 ? C.yellow : C.green);
        }
      },
    });
    R(g, x + 10, top + 82, side - 20, LINE, C.green);
    drawText(g, "PID  COMMAND     CPU", x + 14, top + 82, C.term);
    PROCESSES.forEach((p, i) => drawText(g, p, x + 14, top + 98 + i * LINE, /moth/.test(p) ? C.yellow : /97/.test(p) ? C.red : C.green));
  }
}

// ---------------------------------------------------------------- memory

const hex = (v: number) => v.toString(16).toUpperCase().padStart(2, "0");
const byteColor = (v: number) => (v === 0 ? C.memLine : v > 200 ? C.cyan : C.memText);

function paintMemory(g: G, w: number, y0: number, y1: number, live: Live[]) {
  R(g, 0, y0, w, y1 - y0, C.mem);
  const r = seededRandom("memory");
  const cols = Math.max(2, Math.min(40, Math.floor((w - 122) / 29)));
  const ax = 92 + cols * 22 + 22;
  const bx = (k: number) => 92 + k * 22 + (k >= cols >> 1 ? 8 : 0);
  const plain: number[] = [];
  let whisper = 0;
  for (let i = 0, y = y0 + 6; y < y1; i++, y += LINE) {
    drawText(g, "0x" + (0x7ffc00 + i * 16).toString(16).toUpperCase(), 12, y, C.addr);
    const talks = i % 7 === 3;
    const dead = !talks && i % 9 === 5;
    const msg = WHISPERS[whisper % WHISPERS.length].padEnd(cols);
    if (talks) whisper++;
    else if (!dead) plain.push(y);
    let ascii = "";
    for (let k = 0; k < cols; k++) {
      let v = r() < 0.28 ? 0 : int(r, 1, 255);
      const isDead = dead && k > 3 && k < 12;
      if (talks) v = msg.charCodeAt(k);
      if (isDead) v = [0xde, 0xad, 0xbe, 0xef][k % 4];
      drawText(g, hex(v), bx(k), y, isDead ? C.red : talks ? C.yellow : byteColor(v));
      ascii += talks || (v > 32 && v < 127) ? String.fromCharCode(v) : ".";
    }
    drawText(g, ascii, ax, y, talks ? C.yellow : C.memDim);
  }
  R(g, 84, y0, 1, y1 - y0, C.memLine);
  R(g, ax - 11, y0, 1, y1 - y0, C.memLine);
  // bytes being rewritten under your feet
  plain.forEach((y, i) => {
    if (i % 2) return;
    live.push({
      y0: y,
      y1: y + LINE,
      draw: (l, t) => {
        const step = Math.floor(t * 2 + i * 0.37);
        const k = Math.floor(hash(i, step) * cols);
        const v = Math.floor(hash(i + 999, step) * 256);
        R(l, bx(k), y, 14, 13, C.white);
        drawText(l, hex(v), bx(k), y, C.mem);
      },
    });
  });
}

// ---------------------------------------------------------------- raw bits: memory looked at as if it were pixels

const RAW = [C.ink, C.ink, C.red, C.blue, C.green, C.yellow, C.pink, C.cyan, C.white];

function rawRow(g: G, r: Rand, w: number, y: number, h: number, thin: number) {
  const kind = r();
  if (kind < 0.55) {
    const pat = Array.from({ length: int(r, 2, 9) * 2 }, () => pick(r, RAW));
    const shift = int(r, 0, 4);
    for (let k = 0; k < h; k += 4) for (let x = 0; x < w; x += 4) if (r() > thin) R(g, x, y + k, 4, 4, pat[(x / 4 + (k / 4) * shift) % pat.length]);
  } else if (kind < 0.82) {
    for (let k = 0; k < h; k += 4) for (let x = 0; x < w; x += 4) if (r() < 0.5 - thin * 0.45) R(g, x, y + k, 4, 4, C.white);
  } else
    for (let x = 0; x < w; ) {
      const n = int(r, 2, 30) * 4;
      if (r() > thin) R(g, x, y, n, h, pick(r, RAW));
      x += n;
    }
}

function paintRaw(g: G, w: number, y0: number, y1: number, live: Live[]) {
  R(g, 0, y0, w, WORLD_H - y0, C.ink);
  const r = seededRandom("raw");
  const rows: { y: number; h: number; thin: number }[] = [];
  for (let y = y0; y < y1; ) {
    const h = int(r, 1, 5) * 4;
    const thin = 0.25 + ((y - y0) / (y1 - y0)) * 0.7;
    rawRow(g, r, w, y, h, thin);
    rows.push({ y, h, thin });
    y += h;
  }
  rows.forEach((row, i) => {
    if (i % 9 !== 4) return;
    live.push({
      y0: row.y,
      y1: row.y + row.h,
      draw: (l, t) => {
        R(l, 0, row.y, w, row.h, C.ink);
        rawRow(l, seededRandom(`raw${i}-${Math.floor(t * 1.5 + i * 0.21)}`), w, row.y, row.h, row.thin);
      },
    });
  });
  // and then there's nothing left to run
  const y = BOTTOM_Y + 36;
  ["Segmentation fault (core dumped)", "", "That was the last byte."].forEach((s, i) => drawText(g, s, 12, y + i * LINE, C.white));
  drawText(g, "$", 12, y + 4 * LINE, C.white);
  live.push({ y0: y + 56, y1: y + 70, draw: (l, t) => t % 1 < 0.5 && R(l, 26, y + 4 * LINE, 7, 13, C.white) });
}

// ---------------------------------------------------------------- between two layers

/** The layer above breaks into blocks where the next one shows through. */
function seam(g: G, w: number, y: number, seed: string) {
  const r = seededRandom(seed);
  const above = document.createElement("canvas");
  above.width = w;
  above.height = 64;
  above.getContext("2d")!.drawImage(g.canvas, 0, y - 64, w, 64, 0, 0, w, 64);
  let d = 24;
  for (let x = 0; x < w; x += 16) {
    d = Math.max(0, Math.min(56, d + int(r, -3, 3) * 8));
    if (d) g.drawImage(above, x, 64 - d, 16, d, x, y, 16, d);
    R(g, x, y + d, 16, 2, C.ink);
    if (r() < 0.5) {
      const k = int(r, 1, 2) * 8;
      const by = y + d + int(r, 1, 6) * 8;
      g.drawImage(above, Math.min(w - k, int(r, 0, w >> 4) * 16), 20, k, k, x, by, k, k);
      R(g, x, by + k, k, 1, C.ink);
    }
  }
}

/** Paints the whole fall, top to bottom, once. */
export function paintWorld(w: number): Painted {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = Math.ceil(WORLD_H);
  const g = canvas.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  const live: Live[] = [];
  const y = [0, 1, 2, 3, 4, 5].map((i) => Math.round(zoneTop(i)));
  [paintDesktop, paintEditor, paintTerminal, paintMemory, paintRaw].forEach((paint, i) => {
    g.save();
    g.beginPath();
    g.rect(0, y[i], w, WORLD_H - y[i]);
    g.clip();
    paint(g, w, y[i], y[i + 1], live);
    g.restore();
    if (i) seam(g, w, y[i], `seam${i}`);
  });
  // nothing moves right under a seam, or it would draw over the falling blocks
  return { canvas, live: live.filter((l) => !y.slice(1, 5).some((s) => l.y0 < s + 112 && l.y1 > s - 2)) };
}
