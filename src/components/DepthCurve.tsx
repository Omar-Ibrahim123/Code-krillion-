import { MAX_DEPTH_M, ZONES } from "@/src/config/game";
import { smooth } from "@/src/game/distribution";
import { SPRITES, spriteSize } from "@/src/world/sprites";
import { fmtNum, ZONE_COLOR } from "./lib/format";

const COL = 6;
const H = 84;
const TOP = 22;

/** Everyone's depth as a stepped bell curve, one column per bin, coloured by zone. You're the bug. */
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
  const heights = s.map((v) => Math.round((v / max) * H));
  const W = counts.length * COL;
  const xOf = (m: number) => Math.round((m / MAX_DEPTH_M) * W);
  const mine = depthM === null ? null : Math.min(counts.length - 1, Math.floor(depthM / binSizeM));
  const zoneAt = (m: number) => ZONES.findLast((z) => m >= z.minM) ?? ZONES[0];
  const moth = SPRITES.moth1;
  const mw = spriteSize("moth1").w;
  const mx = mine === null ? 0 : Math.max(0, Math.min(W - mw, mine * COL + COL / 2 - (mw >> 1)));
  const base = TOP + H;
  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${base + 3}`} className="block w-full" shapeRendering="crispEdges" role="img" aria-label={label}>
        {heights.map((h, i) => (
          <g key={i}>
            <rect x={i * COL} y={base - h - 1} width={COL} height={h + 1} fill="#1b1426" />
            {h > 0 ? <rect x={i * COL} y={base - h + 1} width={COL} height={h} fill={i === mine ? "#f6c945" : ZONE_COLOR[zoneAt(i * binSizeM).zone]} /> : null}
          </g>
        ))}
        {medianM === null ? null : (
          <g>
            {Array.from({ length: Math.ceil(H / 6) }, (_, i) => (
              <rect key={i} x={xOf(medianM)} y={TOP + i * 6} width={1} height={3} fill="#fffaf0" />
            ))}
          </g>
        )}
        <rect x={0} y={base} width={W} height={2} fill="#1b1426" />
        {mine === null
          ? null
          : moth.rows.flatMap((row, y) =>
              [...row].map((ch, x) => {
                const fill = (moth.pal as Record<string, string>)[ch];
                return fill ? <rect key={`${x}-${y}`} x={mx + x} y={Math.max(0, base - heights[mine] - 19) + y} width={1} height={1} fill={fill} /> : null;
              }),
            )}
      </svg>
      <figcaption className="mt-2 flex justify-between gap-2">
        <span>0</span>
        {medianM === null ? null : <span>half get past {fmtNum(medianM)}</span>}
        <span>{fmtNum(MAX_DEPTH_M)}</span>
      </figcaption>
    </figure>
  );
}
