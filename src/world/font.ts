/** 3×5 capitals for signs inside the canvas. Rows top to bottom, 3 bits each (the last digit is unused). */
const G: Record<string, string> = {
  A: "257550", B: "656560", C: "744470", D: "655560", E: "746470", F: "746440", G: "745570", H: "557550", I: "722270", J: "111570",
  K: "556550", L: "444470", M: "577550", N: "655550", O: "755570", P: "757440", Q: "755710", R: "756550", S: "747170", T: "722220",
  U: "555570", V: "555520", W: "557750", X: "552550", Y: "557220", Z: "712470",
  "0": "755570", "1": "262270", "2": "717470", "3": "717170", "4": "557110", "5": "747170", "6": "747570", "7": "711220", "8": "757570", "9": "757170",
  ".": "000020", ",": "000024", ":": "020200", "-": "007000", "'": "220000", "!": "222020", "?": "712020", "/": "112440", "+": "027200",
  "(": "244420", ")": "211120", "=": "070700", "_": "000070", "#": "575750", "%": "512450", "*": "525000", ">": "421240", "<": "124210",
};
export function textWidth(s: string): number {
  return Math.max(0, s.length * 4 - 1);
}

export function drawText(g: CanvasRenderingContext2D, s: string, x: number, y: number, color: string): void {
  g.fillStyle = color;
  let cx = Math.round(x);
  const cy = Math.round(y);
  for (const ch of s.toUpperCase()) {
    const rows = G[ch];
    if (rows)
      for (let r = 0; r < 5; r++) {
        const bits = Number(rows[r]);
        for (let b = 0; b < 3; b++) if (bits & (4 >> b)) g.fillRect(cx + b, cy + r, 1, 1);
      }
    cx += 4;
  }
}
