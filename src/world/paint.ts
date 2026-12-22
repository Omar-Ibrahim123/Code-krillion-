import { seededRandom } from "@/src/game/prng";
import { drawText, textWidth } from "./font";
import { DEPTH_PX, FLOOR, PX_PER_LAYER, SKY, WORLD_H, zoneTop } from "./layout";
import { C } from "./palette";
import { drawSprite, spriteSize, type SpriteName } from "./sprites";

type G = CanvasRenderingContext2D;
type Rand = () => number;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const R = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
/** Filled box with a 1px outline and a lit top-left edge. */
const box = (g: G, x: number, y: number, w: number, h: number, fill: string, hi?: string, lo?: string, line: string = C.ink) => {
  R(g, x, y, w, h, line);
  R(g, x + 1, y + 1, w - 2, h - 2, fill);
  if (hi) {
    R(g, x + 1, y + 1, w - 2, 1, hi);
    R(g, x + 1, y + 1, 1, h - 2, hi);
  }
  if (lo) {
    R(g, x + 1, y + h - 2, w - 2, 1, lo);
    R(g, x + w - 2, y + 1, 1, h - 2, lo);
  }
};

/** Ordered-dither blend from colour a (top) to b (bottom), in chunky 1px Bayer steps. */
function dither(g: G, w: number, y0: number, y1: number, a: string, b: string) {
  R(g, 0, y0, w, y1 - y0, a);
  g.fillStyle = b;
  for (let y = y0; y < y1; y++) {
    const t = (y - y0) / (y1 - y0);
    for (let i = 0; i < 4; i++) {
      if (BAYER[(y & 3) * 4 + i] / 16 >= t) continue;
      for (let x = i; x < w; x += 4) g.fillRect(x, y, 1, 1);
    }
  }
}
/** Several stops, holding each colour flat for most of its band. */
function bands(g: G, w: number, y0: number, y1: number, cols: string[]) {
  const step = (y1 - y0) / cols.length;
  cols.forEach((c, i) => {
    const a = Math.round(y0 + i * step);
    const b = Math.round(y0 + (i + 1) * step);
    R(g, 0, a, w, b - a, c);
    if (cols[i + 1]) dither(g, w, b - Math.min(40, Math.round(step * 0.5)), b, c, cols[i + 1]);
  });
}

const pick = <T,>(r: Rand, a: readonly T[]): T => a[Math.floor(r() * a.length)];
const int = (r: Rand, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));

export type Ctx = { g: G; w: number; cx: number; /** width of each side's scenery */ side: number; r: Rand };

export function sign(g: G, text: string, x: number, y: number, w: number) {
  const tw = textWidth(text) + 6;
  const sx = Math.max(1, Math.min(w - tw - 1, Math.round(x)));
  box(g, sx, y, tw, 9, C.cream, C.white, C.plate);
  drawText(g, text, sx + 3, y + 2, C.ink);
}

// ---------------------------------------------------------------- the room

function paintRoom({ g, w, cx }: Ctx) {
  bands(g, w, -SKY, -8, ["#c97a5a", C.wall, C.wallHi]);
  // wallpaper: small plus marks
  for (let y = -SKY + 6; y < -20; y += 16)
    for (let x = ((y / 16) & 1) * 8; x < w; x += 16) {
      R(g, x, y + 1, 3, 1, "#e6a878");
      R(g, x + 1, y, 1, 3, "#e6a878");
    }
  // window with an evening skyline
  const wx = Math.round(cx - 150);
  if (wx > -40) {
    box(g, wx - 4, -166, 74, 92, C.cream, C.white, C.plateLo);
    R(g, wx, -162, 66, 84, C.ink);
    const sky = ["#3d4f9a", "#6a5fae", "#c46f93", "#f0a06a"];
    sky.forEach((c, i) => R(g, wx + 1, -161 + i * 20, 64, 21, c));
    for (let i = 0; i < 3; i++) for (let x = 0; x < 64; x += 2) R(g, wx + 1 + x, -161 + (i + 1) * 20 - 1 - (x % 4 ? 0 : 2), 1, 1, sky[i + 1]);
    [[2, 26, 12], [13, 38, 10], [22, 18, 14], [35, 30, 9], [43, 44, 11], [53, 24, 12]].forEach(([x, h, ww], i) => {
      R(g, wx + x, -79 - h, ww, h, i % 2 ? "#2a2350" : "#352b60");
      for (let yy = 3; yy < h - 2; yy += 5) for (let xx = 2; xx < ww - 2; xx += 4) if ((xx * yy + i) % 3) R(g, wx + x + xx, -79 - h + yy, 2, 2, C.yellow);
    });
    R(g, wx + 32, -162, 2, 84, C.cream);
    R(g, wx, -122, 66, 2, C.cream);
    R(g, wx - 8, -75, 82, 5, C.ink);
    R(g, wx - 7, -74, 80, 3, C.white);
    drawSprite(g, "plant", wx + 6, -90);
  }
  // shelf with manuals
  const sx = Math.round(cx + 82);
  if (sx < w) {
    R(g, sx - 6, -104, 100, 5, C.ink);
    R(g, sx - 5, -103, 98, 3, C.woodHi);
    let x = sx;
    const books: [number, number, string][] = [[7, 30, C.red], [6, 26, C.blueHi], [9, 32, C.cream], [5, 24, C.green], [8, 30, C.orange], [6, 28, "#6a3f9a"], [10, 25, C.teal], [6, 31, C.red]];
    for (const [bw, bh, c] of books) {
      box(g, x, -104 - bh, bw, bh + 1, c);
      R(g, x + 2, -104 - bh + 4, bw - 4, 2, C.white);
      R(g, x + 2, -104 - bh + bh - 6, bw - 4, 1, C.ink);
      x += bw - 1;
    }
    drawSprite(g, "duck", x + 6, -115);
  }
  // the case lid sits at y = 0; the desk runs behind it
  R(g, 0, -10, w, 10, C.ink);
  R(g, 0, -9, w, 9, C.wood);
  R(g, 0, -9, w, 2, C.woodHi);
  for (let x = 5; x < w; x += 23) R(g, x, -5, 11, 1, C.woodDk);

  // the monitor, standing on the case
  const mx = cx - 46;
  R(g, cx - 18, -14, 36, 14, C.ink);
  R(g, cx - 17, -13, 34, 13, C.plateLo);
  R(g, cx - 26, -5, 52, 5, C.ink);
  R(g, cx - 25, -4, 50, 4, C.plate);
  box(g, mx, -84, 92, 72, C.plate, C.cream, C.plateLo);
  R(g, mx + 7, -77, 78, 54, C.plateDk);
  R(g, mx + 8, -76, 76, 52, C.ink);
  R(g, mx + 10, -74, 72, 48, "#16324a");
  // a program on the screen
  const code: [number, number, string][][] = [
    [[0, 9, C.pink], [11, 14, C.sky], [27, 5, C.cream]],
    [[4, 7, C.yellow], [13, 20, C.cream]],
    [[4, 12, C.sky], [18, 4, C.orange], [24, 12, C.green]],
    [[8, 9, C.pink], [19, 16, C.cream]],
    [[8, 22, C.green]],
    [[4, 6, C.pink]],
    [[4, 15, C.sky], [21, 10, C.cream]],
    [[0, 3, C.cream]],
  ];
  code.forEach((l, i) => l.forEach(([x, ww, c]) => R(g, mx + 14 + x, -70 + i * 5, ww, 2, c)));
  R(g, mx + 14 + 5, -70 + 35, 3, 4, C.white);
  R(g, mx + 10, -74, 72, 1, "#2c5a78");
  R(g, mx + 76, -18, 5, 2, C.green);
  R(g, mx + 9, -18, 14, 2, C.plateLo);
  drawSprite(g, "mug", cx + 62, -11);
}

/** A slab across the whole width with a ragged hole in the middle for the bug. */
function slab(c: Ctx, y: number, h: number, hole: number, fill: (x: number, yy: number, ww: number, hh: number) => void) {
  const { cx, w, r } = c;
  for (let yy = 0; yy < h; yy += 4) {
    const jag = int(r, 0, 5);
    const jag2 = int(r, 0, 5);
    fill(0, y + yy, cx - hole - jag, 4);
    fill(cx + hole + jag2, y + yy, w - (cx + hole + jag2), 4);
  }
}

// ---------------------------------------------------------------- zone 0: applications

const WIN_KINDS = ["error", "doc", "chart", "term", "mines", "photo", "sheet", "cards"] as const;

function win(g: G, r: Rand, x: number, y: number, w: number, h: number, kind: (typeof WIN_KINDS)[number]) {
  const title = pick(r, [C.blueLo, C.blueLo, C.redDk, "#6a3f9a", C.greyLo]);
  R(g, x + 2, y + 2, w, h, "rgba(27,20,38,.45)");
  box(g, x, y, w, h, C.plate, C.white, C.plateDk);
  R(g, x + 2, y + 2, w - 4, 6, title);
  R(g, x + 4, y + 4, Math.min(16, w - 18), 2, C.cream);
  box(g, x + w - 9, y + 2, 7, 6, C.plate);
  R(g, x + w - 7, y + 4, 3, 2, C.ink);
  const bx = x + 3;
  const by = y + 10;
  const bw = w - 6;
  const bh = h - 13;
  if (kind === "error") {
    R(g, bx + 2, by + 3, 9, 9, C.red);
    for (let i = 0; i < 5; i++) {
      R(g, bx + 4 + i, by + 5 + i, 1, 1, C.white);
      R(g, bx + 8 - i, by + 5 + i, 1, 1, C.white);
    }
    R(g, bx + 15, by + 2, bw - 20, 1, C.ink);
    R(g, bx + 15, by + 5, bw - 25, 1, C.ink);
    box(g, x + (w >> 1) - 9, y + h - 11, 18, 9, C.plate, C.white, C.plateLo);
    drawText(g, "OK", x + (w >> 1) - 3, y + h - 9, C.ink);
    return;
  }
  R(g, bx, by, bw, bh, kind === "term" ? C.ink : C.white);
  if (kind === "doc") for (let i = 2; i < bh - 2; i += 3) R(g, bx + 2, by + i, (i / 3) % 4 === 3 ? bw * 0.4 : bw - 5 - int(r, 0, 6), 1, C.greyLo);
  if (kind === "term")
    for (let i = 2; i < bh - 3; i += 4) {
      R(g, bx + 2, by + i, 3, 2, C.green);
      R(g, bx + 7, by + i, int(r, 5, bw - 12), 2, i % 8 === 2 ? C.greyHi : C.green);
    }
  if (kind === "chart")
    for (let i = 3; i < bw - 5; i += 6) {
      const hh = int(r, 4, bh - 4);
      R(g, bx + i, by + bh - hh, 4, hh, pick(r, [C.red, C.blueHi, C.yellow, C.green]));
    }
  if (kind === "mines")
    for (let i = 0; i < bw - 4; i += 5)
      for (let j = 0; j < bh - 4; j += 5) {
        const open = r() < 0.4;
        R(g, bx + i, by + j, 5, 5, C.plateLo);
        R(g, bx + i, by + j, 4, 4, open ? C.greyHi : C.plate);
        if (open && r() < 0.6) R(g, bx + i + 1, by + j + 1, 2, 2, pick(r, [C.blueHi, C.green, C.red]));
      }
  if (kind === "photo") {
    R(g, bx, by, bw, bh, C.sky);
    R(g, bx + bw - 10, by + 3, 6, 6, C.yellow);
    for (let i = 0; i < bw; i++) R(g, bx + i, by + bh - Math.round(6 + 5 * Math.abs(Math.sin(i / 7))), 1, 12 > bh ? bh : Math.round(6 + 5 * Math.abs(Math.sin(i / 7))), C.green);
  }
  if (kind === "sheet") {
    R(g, bx, by, bw, 3, C.green);
    for (let i = 0; i < bw; i += 8) R(g, bx + i, by, 1, bh, C.greyHi);
    for (let j = 3; j < bh; j += 4) {
      R(g, bx, by + j, bw, 1, C.greyHi);
      if (r() < 0.8) R(g, bx + 2 + 8 * int(r, 0, 2), by + j + 2, 4, 1, C.greyLo);
    }
  }
  if (kind === "cards") {
    R(g, bx, by, bw, bh, "#2f7d46");
    for (let i = 0; i < 9 && i * 4 + 10 < bw; i++) {
      const yy = by + Math.min(bh - 11, Math.abs(((i * 5) % 16) - 8));
      box(g, bx + i * 4, yy, 8, 11, C.white);
      R(g, bx + i * 4 + 2, yy + 3, 2, 3, i % 2 ? C.red : C.ink);
    }
  }
}

function paintApps(c: Ctx) {
  const { g, w, cx, side, r } = c;
  const y0 = zoneTop(0);
  const y1 = zoneTop(1);
  bands(g, w, y0, y1, ["#5fc0ae", C.tealHi, "#2f9f9a", C.teal, C.tealLo, C.tealDk]);
  // evening light falling through the vent
  for (let i = 0; i < 5; i++) {
    const sx = cx - 46 + i * 20;
    for (let y = 14; y < 200; y++) {
      if (r() < y / 220) continue;
      const x = Math.round(sx + (y - 14) * 0.35);
      for (let k = 0; k < 9; k++) if (BAYER[(y & 3) * 4 + ((x + k) & 3)] / 16 > y / 200) R(g, x + k, y, 1, 1, "#9fe0c4");
    }
  }
  // wallpaper clouds
  for (let y = 60; y < y1 - 80; y += 62) {
    const x = int(r, side * 0.6, w - side * 0.6 - 30);
    const col = y < 260 ? "#8ad6c4" : y < 420 ? "#3fa7a3" : "#1f7886";
    R(g, x + 6, y, 14, 3, col);
    R(g, x + 2, y + 3, 26, 4, col);
    R(g, x, y + 6, 34, 4, col);
  }
  for (const left of [true, false]) {
    let y = left ? 26 : 34;
    let n = left ? 0 : 3;
    while (y < y1 - 56) {
      const ww = int(r, 40, Math.max(46, Math.min(72, side - 4)));
      const hh = int(r, 32, 46);
      const x = left ? int(r, -8, Math.max(-6, side - ww - 2)) : w - ww - int(r, -8, Math.max(-6, side - ww - 2));
      const kind = WIN_KINDS[n++ % WIN_KINDS.length];
      if (kind === "error") {
        // the classic: one error dragged across a hung desktop
        for (let i = 0; i < 9; i++) win(g, r, x + (left ? i * 3 - 10 : 10 - i * 3), y + i * 4, 48, 30, "error");
        y += 74;
      } else {
        win(g, r, x, y, ww, hh, kind);
        y += hh + int(r, 5, 16);
      }
    }
  }
}

// ---------------------------------------------------------------- zone 1: kernel

type Pipe = { x: number; y: number };
function pipe(g: G, pts: Pipe[], t: number, col: [string, string, string]) {
  const seg = (a: Pipe, b: Pipe, grow: number, c: string, off: number, th: number) => {
    if (a.x === b.x) R(g, a.x - grow + off, Math.min(a.y, b.y) - grow, th, Math.abs(a.y - b.y) + grow * 2, c);
    else R(g, Math.min(a.x, b.x) - grow, a.y - grow + off, Math.abs(a.x - b.x) + grow * 2, th, c);
  };
  const h = t >> 1;
  for (let i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i], h + 1, C.ink, 0, t + 2);
  for (let i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i], h, col[1], 0, t);
  for (let i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i], h, col[0], 1, 2);
  for (let i = 1; i < pts.length; i++) seg(pts[i - 1], pts[i], h, col[2], t - 2, 2);
  pts.forEach((p, i) => {
    if (i && i < pts.length - 1) box(g, p.x - h - 2, p.y - h - 2, t + 4, t + 4, col[1], col[0], col[2]);
  });
}

function paintKernel(c: Ctx) {
  const { g, w, cx, side, r } = c;
  const y0 = zoneTop(1);
  const y1 = zoneTop(2);
  bands(g, w, y0, y1, [C.blue, "#2138a4", C.blueLo, "#17257a", C.blueDk]);
  // the faint hex of a very old crash screen
  for (let y = y0 + 40; y < y1 - 20; y += 13) {
    let x = cx - 88 + int(r, 0, 10);
    while (x < cx + 80) {
      const s = r() < 0.12 ? pick(r, ["PANIC", "FORK", "EXEC", "IRQ 7", "EPERM"]) : Math.floor(r() * 65536).toString(16).padStart(4, "0");
      if (r() < 0.72) drawText(g, s, x, y, y < y0 + 230 ? "#3450c4" : "#22348e");
      x += s.length * 4 + 6;
    }
  }
  const cols: [string, string, string][] = [
    [C.white, C.greyHi, C.greyLo],
    ["#ffd08a", C.orange, "#9a4f22"],
    ["#9ff0ea", "#3fb3ba", "#1d6a78"],
    ["#ff9a86", C.red, C.redDk],
  ];
  for (const left of [true, false]) {
    const X = (d: number) => Math.round(left ? d : w - d);
    for (let k = 0; k < 4; k++) {
      const t = [11, 7, 9, 7][k];
      let d = side * [0.1, 0.36, 0.6, 0.85][k];
      let y = y0 + 20;
      const pts: Pipe[] = [{ x: X(d), y: y0 + 8 }];
      while (y < y1 + 10) {
        y += int(r, 34, 86);
        pts.push({ x: X(d), y });
        d = Math.max(4, Math.min(side - 4, side * r()));
        pts.push({ x: X(d), y });
      }
      pts.push({ x: X(d), y: y + 40 });
      pipe(g, pts, t, cols[(k + (left ? 0 : 2)) % 4]);
    }
    // gauges
    for (let i = 0; i < 4; i++) {
      const gx = X(side * (0.3 + 0.5 * r()));
      const gy = y0 + 90 + i * 130 + int(r, 0, 40);
      box(g, gx - 8, gy - 8, 16, 16, C.cream, C.white, C.plateLo);
      R(g, gx - 5, gy - 1, 1, 3, C.ink);
      R(g, gx + 4, gy - 1, 1, 3, C.ink);
      R(g, gx - 1, gy - 5, 2, 2, C.ink);
      for (let q = 0; q < 5; q++) R(g, gx + q - 1, gy + 1 - q, 1, 1, C.red);
      R(g, gx - 1, gy + 1, 2, 2, C.ink);
    }
  }
}

function firewall(c: Ctx, y: number) {
  const { g, w } = c;
  slab(c, y, 32, 30, (x, yy, ww) => {
    const row = Math.floor((yy - y) / 8);
    R(g, x, yy, ww, 4, C.redDk);
    for (let bx = (row % 2 ? -8 : 0); bx < w; bx += 16) {
      const a = Math.max(x, bx);
      const b = Math.min(x + ww, bx + 15);
      if (b <= a) continue;
      const top = (yy - y) % 8 === 0;
      R(g, a, yy, b - a, top ? 4 : 3, bx % 48 === 0 ? "#b8483a" : C.red);
      if (top) R(g, a, yy, b - a, 1, "#ee7a5a");
    }
  });
}

// ---------------------------------------------------------------- zone 2: memory

function paintMemory(c: Ctx) {
  const { g, w, cx, side, r } = c;
  const y0 = zoneTop(2);
  const y1 = zoneTop(3);
  bands(g, w, y0, y1, ["#5c2a52", C.plum, "#3f1c40", C.plumLo, C.plumDk]);
  // columns of bits far behind
  for (let x = cx - 86; x < cx + 86; x += 9)
    for (let y = y0 + 40; y < y1 - 14; y += 8) if (r() < 0.3) drawText(g, r() < 0.5 ? "0" : "1", x, y, y < y0 + 300 ? "#6b3460" : "#482148");
  const cw = 12;
  const ch = 11;
  for (const left of [true, false]) {
    const n = Math.max(2, Math.floor((side - 4) / cw));
    const rackW = n * cw + 1;
    const x0 = left ? side - rackW - 3 : w - side + 3;
    let row = 0;
    let addr = 0x1a00 + (left ? 0 : 0x80);
    let blockCol: string = C.orange;
    let run = 0;
    for (let y = y0 + 44; y < y1 - 22; y += ch, row++) {
      if (row % 9 === 8) {
        // a shelf label every eight rows
        R(g, left ? 0 : x0 - 2, y, left ? side : w, ch - 2, C.ink);
        R(g, left ? 0 : x0 - 1, y + 1, left ? side - 1 : w, ch - 4, "#a85a4a");
        drawText(g, "0X" + addr.toString(16), left ? Math.max(2, x0 + 4) : x0 + 4, y + 2, C.cream);
        addr += 0x40;
        continue;
      }
      for (let i = -3; i < n + 3; i++) {
        const x = x0 + i * cw;
        if ((left ? i >= n : i < 0)) continue;
        if (x > w || x < -cw) continue;
        R(g, x, y, cw + 1, ch + 1, C.ink);
        R(g, x + 1, y + 1, cw - 1, ch - 1, "#27122b");
        if (run-- <= 0) {
          run = int(r, 1, 7);
          blockCol = r() < 0.34 ? "" : pick(r, [C.orange, C.yellow, C.cream, C.pink, "#c25a52", "#8f5aa8"]);
        }
        if (blockCol) {
          R(g, x + 2, y + 3, cw - 3, ch - 3, blockCol);
          R(g, x + 2, y + 3, cw - 3, 1, C.white);
          R(g, x + 2, y + ch - 2, cw - 3, 1, "rgba(27,20,38,.35)");
        }
      }
    }
  }
}

// ---------------------------------------------------------------- zone 3: logic

function chip(g: G, x: number, y: number, w: number, h: number, label: string) {
  for (let i = 3; i < h - 3; i += 5) {
    R(g, x - 3, y + i, w + 6, 3, C.ink);
    R(g, x - 3, y + i, w + 6, 2, C.greyHi);
  }
  box(g, x, y, w, h, "#2a2533", "#4a4458", "#1f1a28");
  R(g, x + (w >> 1) - 2, y + 1, 4, 2, C.ink);
  const tw = textWidth(label);
  if (tw < w - 4) drawText(g, label, x + ((w - tw) >> 1), y + (h >> 1) - 2, C.grey);
}

export type Trace = { x: number; y0: number; y1: number };

function gate(g: G, x: number, y: number, k: number, col: string) {
  // 0 AND, 1 OR, 2 NOT, as white board markings
  g.fillStyle = col;
  const art = [
    ["#######...", "#......##.", "#........#", "#........#", "#........#", "#......##.", "#######..."],
    ["#####.....", ".#...###..", "..#.....#.", "..#......#", "..#.....#.", ".#...###..", "#####....."],
    ["##........", "#.##......", "#...##.##.", "#.....#..#", "#...##.##.", "#.##......", "##........"],
  ][k];
  art.forEach((row, j) => [...row].forEach((ch, i) => ch === "#" && g.fillRect(x + i, y + j, 1, 1)));
  if (k === 2) R(g, x - 4, y + 3, 4, 1, col);
  else {
    R(g, x - 4, y + 1, 5, 1, col);
    R(g, x - 4, y + 5, 5, 1, col);
  }
  R(g, x + 10, y + 3, 5, 1, col);
}

function paintLogic(c: Ctx): Trace[] {
  const { g, w, cx, side, r } = c;
  const y0 = zoneTop(3);
  const y1 = zoneTop(4);
  const traces: Trace[] = [];
  bands(g, w, y0, y1, ["#1d7552", C.pcb, "#13533f", C.pcbLo, C.pcbDk]);
  // copper, running down with 45° jogs
  for (let k = 0; k < Math.floor(w / 9); k++) {
    let x = 4 + k * 9;
    let y = y0 + 20;
    const mid = Math.abs(x - cx) < 60;
    while (y < y1) {
      const len = int(r, 30, 130);
      const e = Math.min(y1, y + len);
      if (!(mid && r() < 0.45)) {
        const col = y < y0 + 330 ? (mid ? "#23845a" : C.gold) : mid ? "#155a44" : C.goldDk;
        R(g, x, y, 2, e - y, col);
        if (!mid) R(g, x, y, 1, e - y, y < y0 + 330 ? C.yellow : C.gold);
        if (r() < 0.3) {
          box(g, x - 2, e - 5, 6, 6, col);
          R(g, x, e - 3, 2, 2, C.ink);
        }
        traces.push({ x, y0: y, y1: e });
        const d = pick(r, [-9, 9]);
        for (let i = 0; i < 9 && e + i < y1; i++) R(g, x + (Math.sign(d) * i), e + i, 2, 2, col);
        x += d;
      }
      y = e + 9;
    }
  }
  const names = ["74LS00", "NE555", "6502", "74138", "Z80", "8086", "NAND", "2114", "74181"];
  for (const left of [true, false]) {
    let y = y0 + 48;
    let i = left ? 0 : 4;
    while (y < y1 - 60) {
      const cwid = Math.min(side - 10, int(r, 32, 46));
      const chh = int(r, 34, 58);
      const x = left ? int(r, 2, Math.max(3, side - cwid - 6)) : w - cwid - int(r, 2, Math.max(3, side - cwid - 6));
      chip(g, x, y, cwid, chh, names[i++ % names.length]);
      y += chh + 8;
      const ex = left ? int(r, 4, side - 20) : w - int(r, 18, side - 4);
      if (i % 3 === 0) {
        // capacitors
        for (let q = 0; q < 3; q++) {
          const xx = ex + (left ? q : -q) * 11;
          box(g, xx, y, 9, 15, C.blueHi, "#8aa6f4", C.blueLo);
          R(g, xx + 1, y + 1, 7, 3, C.greyHi);
          R(g, xx + 6, y + 5, 2, 8, C.greyHi);
        }
        y += 24;
      } else if (i % 3 === 1) {
        // resistors
        for (let q = 0; q < 2; q++) {
          R(g, ex - 6, y + 3 + q * 9, 32, 1, C.greyHi);
          box(g, ex, y + q * 9, 20, 7, "#d9b27a", C.cream, "#a87d48");
          [C.red, C.orange, C.yellow, C.gold].forEach((cc, b) => R(g, ex + 3 + b * 4, y + 1 + q * 9, 2, 5, r() < 0.5 ? cc : C.blueHi));
        }
        y += 26;
      } else {
        gate(g, ex, y + 2, int(r, 0, 2), C.white);
        y += 20;
      }
    }
  }
  for (let y = y0 + 60; y < y1 - 30; y += 74) gate(g, int(r, cx - 70, cx + 50), y, int(r, 0, 2), y < y0 + 330 ? "#5fc79a" : "#2f8064");
  return traces;
}

// ---------------------------------------------------------------- zone 4: silicon

function paintSilicon(c: Ctx) {
  const { g, w, cx, side, r } = c;
  const y0 = zoneTop(4);
  bands(g, w, y0, DEPTH_PX, ["#2b1c3e", "#20152f", C.die, "#120c1c", C.dieDk]);
  const hues = [
    ["#b0476a", "#7a2f58"],
    ["#c98a3a", "#8a5428"],
    ["#3a8a92", "#235a6a"],
    ["#6a55b0", "#443678"],
    ["#4f9a5a", "#2f6a48"],
  ];
  // floorplan blocks: smaller and smaller as you go down
  for (const left of [true, false]) {
    let y = y0 + 40;
    while (y < DEPTH_PX - 10) {
      const t = (y - y0) / (DEPTH_PX - y0);
      const bh = int(r, 12, Math.round(52 - 30 * t));
      let d = -int(r, 0, 10);
      while (d < side - 4) {
        const bw = Math.min(side - d, int(r, 10, Math.round(44 - 22 * t)));
        const [a, b] = pick(r, hues);
        const x = left ? d : w - d - bw;
        R(g, x, y, bw - 2, bh - 2, b);
        const mode = int(r, 0, 2);
        if (mode === 0) for (let i = 1; i < bw - 3; i += 2) R(g, x + i, y + 1, 1, bh - 4, a);
        if (mode === 1) for (let i = 1; i < bh - 3; i += 2) R(g, x + 1, y + i, bw - 4, 1, a);
        if (mode === 2) for (let i = 1; i < bw - 3; i += 3) for (let j = 1; j < bh - 3; j += 3) R(g, x + i, y + j, 2, 2, a);
        R(g, x, y, bw - 2, 1, a);
        d += bw;
      }
      y += bh;
    }
  }
  // the crystal, seen in the open middle
  for (let y = y0 + 60, k = 0; y < DEPTH_PX - 6; y += 14, k++)
    for (let x = cx - 84 + (k % 2) * 8; x < cx + 84; x += 16) {
      if (Math.abs(x - cx) > w / 2 - side + 2) continue;
      const col = "#4a3866";
      for (let i = 2; i < 7; i++) {
        R(g, x + i, y + i * 1.7, 1, 1, "#33264a");
        R(g, x - i + 1, y + i * 1.7, 1, 1, "#33264a");
      }
      R(g, x - 1, y - 1, 3, 3, col);
      R(g, x - 1, y - 1, 1, 1, "#8a76b0");
    }
}

function paintMetal({ g, w, cx }: Ctx) {
  const y = DEPTH_PX;
  bands(g, w, y, y + FLOOR, [C.greyHi, C.grey, "#8b8897", C.greyLo, "#555166", C.greyDk]);
  R(g, 0, y - 1, w, 1, C.ink);
  R(g, 0, y, w, 2, C.white);
  for (let i = 0; i < 60; i++) R(g, (i * 53) % w, y + 6 + ((i * 29) % 90), 8 + (i % 5) * 5, 1, i % 2 ? C.white : C.grey);
  for (let x = cx % 40; x < w; x += 40) {
    R(g, x, y + 6, 4, 4, C.greyDk);
    R(g, x, y + 6, 3, 3, C.white);
  }
  const s = "HELLO, WORLD";
  const tx = cx - (textWidth(s) >> 1);
  drawText(g, s, tx + 1, y + 21, C.white);
  drawText(g, s, tx, y + 20, C.greyDk);
}

// ---------------------------------------------------------------- landmarks

type Landmark = { at: number; left: boolean; art: SpriteName; sign: string };
export const LANDMARKS: Landmark[] = [
  { at: 760, left: true, art: "bin", sign: "RECYCLE BIN" },
  { at: 1560, left: false, art: "cookie", sign: "ACCEPT ALL?" },
  { at: 2700, left: true, art: "daemon0", sign: "BEWARE OF DAEMON" },
  { at: 3480, left: false, art: "grave", sign: "ZOMBIE PROCESS" },
  { at: 4900, left: true, art: "gc", sign: "GARBAGE DAY" },
  { at: 5900, left: false, art: "duck", sign: "ASK THE DUCK" },
  { at: 7200, left: true, art: "moth1", sign: "GRANDMA, 1947" },
  { at: 8300, left: false, art: "bottle", sign: "MAGIC SMOKE" },
  { at: 9700, left: true, art: "bit1", sign: "LOST: 1 BIT" },
];
export const PX_OF = (depth: number) => depth * PX_PER_LAYER;

function paintLandmarks({ g, w, side }: Ctx) {
  for (const m of LANDMARKS) {
    const { w: sw, h: sh } = spriteSize(m.art);
    const bw = Math.max(sw + 14, 40);
    const bh = sh + 12;
    const y = Math.round(PX_OF(m.at));
    const x = m.left ? Math.max(2, side - bw - 4) : Math.min(w - bw - 2, w - side + 4);
    // a niche cut into the scenery, so each one reads at a glance
    box(g, x - 2, y - 2, bw + 4, bh + 4, C.plateDk, C.plate, C.plateDk);
    R(g, x, y, bw, bh, C.ink);
    R(g, x + 1, y + 1, bw - 2, bh - 2, m.art === "moth1" ? C.cream : "#33405e");
    if (m.art === "moth1") {
      for (let i = 4; i < bh - 2; i += 4) R(g, x + 1, y + i, bw - 2, 1, "#c9d3d0");
      drawSprite(g, m.art, x + ((bw - sw) >> 1), y + 6);
      R(g, x + (bw >> 1) - 14, y + 11, 28, 4, "rgba(255,235,170,.8)");
    } else {
      R(g, x + 1, y + bh - 5, bw - 2, 4, C.plateDk);
      drawSprite(g, m.art, x + ((bw - sw) >> 1), y + bh - 4 - sh);
    }
    sign(g, m.sign, x + (bw >> 1) - ((textWidth(m.sign) + 6) >> 1), y + bh + 1, w);
  }
}

// ---------------------------------------------------------------- everything

export type World = { canvas: HTMLCanvasElement; traces: Trace[]; side: number };

/** Paint the whole column once. The camera then just slides over it. */
export function paintWorld(w: number): World {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = WORLD_H;
  const g = canvas.getContext("2d")!;
  g.translate(0, SKY);
  const cx = Math.round(w / 2);
  const side = Math.max(22, Math.min(150, Math.round((w - 196) / 2)));
  const c: Ctx = { g, w, cx, side, r: seededRandom("bare-metal") };

  paintApps(c);
  paintRoom(c);
  // the lid: beige plastic, with a vent over the middle
  slab(c, 0, 16, 34, (x, yy, ww) => {
    R(g, x, yy, ww, 4, yy < 4 ? C.cream : yy < 12 ? C.plate : C.plateLo);
  });
  R(g, 0, 0, w, 1, C.ink);
  R(g, 0, 16, cx - 40, 1, C.ink);
  R(g, cx + 40, 16, w, 1, C.ink);
  for (let i = -2; i <= 2; i++) R(g, cx + i * 14 - 2, 0, 5, 14, C.plate);
  for (const dir of [-1, 1]) for (let i = 0; i < 5; i++) R(g, cx + dir * (52 + i * 7) - 1, 4, 3, 8, C.plateDk);

  paintKernel(c);
  // the taskbar is the floor of the desktop
  const tb = zoneTop(1) - 8;
  slab(c, tb, 24, 28, (x, yy, ww) => R(g, x, yy, ww, 4, yy === tb ? C.white : yy >= tb + 20 ? C.plateDk : C.plate));
  box(g, 4, tb + 5, 32, 13, C.plate, C.white, C.plateDk);
  R(g, 7, tb + 8, 3, 3, C.red);
  R(g, 11, tb + 8, 3, 3, C.green);
  R(g, 7, tb + 12, 3, 3, C.blueHi);
  R(g, 11, tb + 12, 3, 3, C.yellow);
  drawText(g, "HALT", 17, tb + 9, C.ink);
  box(g, w - 34, tb + 5, 30, 13, C.plate, C.plateDk, C.white);
  drawText(g, "03:14", w - 29, tb + 9, C.ink);

  paintMemory(c);
  firewall(c, zoneTop(2) - 8);

  const traces = paintLogic(c);
  // gold edge connector: the memory stick plugs into the board
  const ec = zoneTop(3) - 8;
  slab(c, ec, 28, 28, (x, yy, ww) => {
    R(g, x, yy, ww, 4, yy < ec + 12 ? C.pcbHi : C.ink);
    if (yy >= ec + 12) for (let q = 2; q < w; q += 7) if (q >= x && q + 4 <= x + ww) R(g, q, yy, 4, 4, yy === ec + 12 ? C.white : C.yellow);
  });

  paintSilicon(c);
  // chip package lid
  const pk = zoneTop(4) - 8;
  slab(c, pk, 28, 26, (x, yy, ww) => {
    R(g, x, yy, ww, 4, yy === pk ? "#5a5468" : "#2a2533");
    if (yy >= pk + 20) R(g, x, yy, ww, 4, C.gold);
  });
  drawText(g, "NO USER SERVICEABLE PARTS", Math.max(3, cx - 34 - textWidth("NO USER SERVICEABLE PARTS")), pk + 9, C.greyLo);
  drawText(g, "INSIDE", cx + 38, pk + 9, C.greyLo);

  paintMetal(c);
  paintLandmarks(c);
  return { canvas, traces, side };
}
