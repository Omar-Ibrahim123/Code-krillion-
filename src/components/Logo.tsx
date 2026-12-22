/** The wordmark, drawn by hand on a 7×9 grid: two lines of cast metal with a lit top edge. */
const L: Record<string, string[]> = {
  B: ["######.", "#######", "##...##", "##...##", "######.", "##...##", "##...##", "#######", "######."],
  A: ["..###..", ".#####.", "##...##", "##...##", "##...##", "#######", "#######", "##...##", "##...##"],
  R: ["######.", "#######", "##...##", "##...##", "######.", "#####..", "##.###.", "##..###", "##...##"],
  E: ["#######", "#######", "##.....", "##.....", "#####..", "##.....", "##.....", "#######", "#######"],
  M: ["##...##", "###.###", "#######", "#######", "##.#.##", "##...##", "##...##", "##...##", "##...##"],
  T: ["#######", "#######", "..##...", "..##...", "..##...", "..##...", "..##...", "..##...", "..##..."],
  L: ["##.....", "##.....", "##.....", "##.....", "##.....", "##.....", "##.....", "#######", "#######"],
};
const SHADE = ["#fffaf0", "#f3e9cf", "#f3e9cf", "#d7d5da", "#a9a7b0", "#d7d5da", "#a9a7b0", "#8b8897", "#6d6a7a"];

export function Logo({ className }: { className?: string }) {
  const cells: { x: number; y: number; c: string }[] = [];
  const word = (s: string, ox: number, oy: number) =>
    [...s].forEach((ch, i) => L[ch].forEach((row, y) => [...row].forEach((p, x) => p === "#" && cells.push({ x: ox + i * 8 + x, y: oy + y, c: SHADE[y] }))));
  word("BARE", 5, 1);
  word("METAL", 1, 12);
  return (
    <svg viewBox="0 0 41 23" shapeRendering="crispEdges" className={className} aria-hidden="true">
      {cells.map((k) => (
        <rect key={`o${k.x}-${k.y}`} x={k.x - 0.5} y={k.y - 0.5} width={2} height={2.6} fill="#1b1426" />
      ))}
      {cells.map((k) => (
        <rect key={`${k.x}-${k.y}`} x={k.x} y={k.y} width={1} height={1} fill={k.c} />
      ))}
    </svg>
  );
}
