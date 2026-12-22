import { MAX_DEPTH_M, ZONES } from "@/src/config/game";
import { smooth } from "@/src/game/distribution";
import { SPRITES, spriteSize } from "@/src/world/sprites";
import { fmtNum, ZONE_COLOR } from "./lib/format";

/** One block is 6×7 with a 1px gap. */
const COL = 7;
const ROW = 8;
const ROWS = 15;
const TOP = 20;

/** Everyone's depth as a bell curve built out of blocks, coloured by layer. You're the bug. */
export function DepthCurve({
  counts,
  binSizeM,
  depthM,
  medianM,
  label,
}: {
  counts: number[];
  binSizeM: number;
  depthM: number | null;
  medianM: number | null;
  label: string;
}) {
  const s = smooth(counts);
  const max = Math.max(...s, 0.0001);
  const mine = depthM === null ? null : Math.min(counts.length - 1, Math.floor(depthM / binSizeM));
  // your own column always has at least the block you're standing on
  const blocks = s.map((v, i) => Math.max(Math.round((v / max) * ROWS), i === mine ? 1 : 0));
  const W = counts.length * COL - 1;
  const base = TOP + ROWS * ROW;
  const zoneAt = (m: number) => ZONES.findLast((z) => m >= z.minM) ?? ZONES[0];
  const moth = SPRITES.moth1;
  const mw = spriteSize("moth1").w;
  const mx = mine === null ? 0 : Math.max(0, Math.min(W - mw, mine * COL + 3 - (mw >> 1)));
  const my = mine === null ? 0 : base - blocks[mine] * ROW - spriteSize("moth1").h - 2;
  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${base + 2}`} className="block w-full" shapeRendering="crispEdges" role="img" aria-label={label}>
        {blocks.flatMap((n, i) =>
          Array.from({ length: n }, (_, j) => (
            <rect key={`${i}-${j}`} x={i * COL} y={base - (j + 1) * ROW} width={COL - 1} height={ROW - 1} fill={i === mine ? "#ffd23f" : ZONE_COLOR[zoneAt(i * binSizeM).zone]} />
          )),
        )}
        <rect x={0} y={base} width={W} height={1} fill="currentColor" />
        {mine === null
          ? null
          : moth.rows.flatMap((row, y) =>
              [...row].map((ch, x) => {
                const fill = (moth.pal as Record<string, string>)[ch];
                return fill ? <rect key={`m${x}-${y}`} x={mx + x} y={my + y} width={1} height={1} fill={fill} /> : null;
              }),
            )}
      </svg>
      <figcaption className="mt-2 flex justify-between gap-2 text-dim">
        <span>0</span>
        {medianM === null ? null : <span>half get past {fmtNum(medianM)}</span>}
        <span>{fmtNum(MAX_DEPTH_M)}</span>
      </figcaption>
    </figure>
  );
}
