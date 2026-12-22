import { GLYPHS } from "./glyphs";

/** The one font of the game, at its native size: every character is 7 wide on a 14 tall line. */
export const CH = 7;
export const LINE = 14;
const N = 94;

const sheets = new Map<string, HTMLCanvasElement>();

/** All glyphs side by side in one colour. */
function sheet(color: string): HTMLCanvasElement {
  const hit = sheets.get(color);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = N * 8;
  cv.height = LINE;
  const g = cv.getContext("2d")!;
  g.fillStyle = color;
  for (let n = 0; n < N; n++)
    for (let y = 0; y < LINE; y++) {
      const bits = parseInt(GLYPHS.substr((n * LINE + y) * 2, 2), 16);
      for (let x = 0; x < 8; x++) if (bits & (128 >> x)) g.fillRect(n * 8 + x, y, 1, 1);
    }
  sheets.set(color, cv);
  return cv;
}

export const textWidth = (s: string) => s.length * CH;

/** ASCII only. y is the top of the line. */
export function drawText(g: CanvasRenderingContext2D, s: string, x: number, y: number, color: string): void {
  const src = sheet(color);
  let cx = Math.round(x);
  const cy = Math.round(y);
  for (let i = 0; i < s.length; i++, cx += CH) {
    const n = s.charCodeAt(i) - 33;
    if (n >= 0 && n < N) g.drawImage(src, n * 8, 0, 8, LINE, cx, cy, 8, LINE);
  }
}
export const drawCentered = (g: CanvasRenderingContext2D, s: string, cx: number, y: number, color: string) => drawText(g, s, cx - textWidth(s) / 2, y, color);
