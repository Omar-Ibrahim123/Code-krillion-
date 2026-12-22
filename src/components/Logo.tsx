/** The wordmark: CORE is solid, DUMP is losing its bytes. Drawn by hand on an 8-row grid. */
const L: Record<string, string[]> = {
  C: [".#####", "######", "##..##", "##....", "##....", "##..##", "######", ".#####"],
  O: [".####.", "######", "##..##", "##..##", "##..##", "##..##", "######", ".####."],
  R: ["#####.", "######", "##..##", "##..##", "#####.", "####..", "##.##.", "##..##"],
  E: ["######", "######", "##....", "#####.", "#####.", "##....", "######", "######"],
  D: ["#####.", "######", "##..##", "##..##", "##..##", "##..##", "######", "#####."],
  U: ["##..##", "##..##", "##..##", "##..##", "##..##", "##..##", "######", ".####."],
  M: ["##...##", "###.###", "#######", "##.#.##", "##...##", "##...##", "##...##", "##...##"],
  P: ["#####.", "######", "##..##", "##..##", "######", "#####.", "##....", "##...."],
};
const HEAT = ["#ffd23f", "#ffd23f", "#ffd23f", "#ff9a3c", "#ff9a3c", "#e5432f", "#e5432f", "#e5432f"];
const W = 29;

function cells() {
  const out: { x: number; y: number; c: string }[] = [];
  const word = (s: string, top: number, dump: boolean) => {
    let x = Math.floor((W - [...s].reduce((n, ch) => n + L[ch][0].length + 1, -1)) / 2);
    for (const ch of s) {
      L[ch].forEach((row, y) =>
        [...row].forEach((p, i) => {
          if (p !== "#") return;
          // the last two rows come loose: the same cells every time
          const n = ((x + i) * 7 + y * 13) % 10;
          const loose = dump && ((y === 6 && n < 3) || (y === 7 && n < 6));
          out.push({ x: x + i, y: top + y + (loose ? 1 + (((x + i) * 5 + y) % 4) : 0), c: dump ? HEAT[y] : "#fffaf0" });
        }),
      );
      x += L[ch][0].length + 1;
    }
  };
  word("CORE", 0, false);
  word("DUMP", 10, true);
  return out;
}
const CELLS = cells();

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox={`-1 -1 ${W + 2} 24`} shapeRendering="crispEdges" className={className} aria-hidden="true">
      {CELLS.map((k, i) => (
        <rect key={i} x={k.x} y={k.y} width={1} height={1} fill={k.c} />
      ))}
    </svg>
  );
}
