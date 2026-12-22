"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_DEPTH_M, ZONES } from "@/src/config/game";
import { zoneForDepth } from "@/src/engine/rarity";
import { fmtNum, ZONE_COLOR, zoneInfo } from "./lib/format";

/** Counts towards `value` in visible jumps while the bug falls. */
function useCount(value: number, ms = 1500): number {
  const [n, setN] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const a = from.current;
    if (a === value) return;
    const t0 = Date.now();
    const id = window.setInterval(() => {
      const k = Math.min(1, (Date.now() - t0) / ms);
      const v = Math.round(a + (value - a) * (1 - (1 - k) * (1 - k)));
      from.current = v;
      setN(v);
      if (k >= 1) window.clearInterval(id);
    }, 60);
    return () => window.clearInterval(id);
  }, [value, ms]);
  return n;
}

/** Depth so far: a number, the zone, and a little core sample of the whole machine. */
export function DepthMeter({ depth }: { depth: number }) {
  const n = useCount(depth);
  const zone = zoneInfo(zoneForDepth(n));
  return (
    <aside
      data-testid="depth-meter"
      aria-label={`${fmtNum(depth)} layers down, ${zoneInfo(zoneForDepth(depth)).name}`}
      className="plate absolute top-1 right-3 flex items-stretch gap-3 p-3 sm:right-6"
    >
      <div className="text-right">
        <p className="font-display text-[30px] leading-none tabular-nums sm:text-[38px]">{fmtNum(n)}</p>
        <p className="mt-1 text-[13px] leading-tight sm:text-[16.5px]">{zone.name}</p>
      </div>
      <div className="relative w-4 shrink-0 bg-ink p-[3px]" aria-hidden="true">
        <div className="flex h-full flex-col">
          {ZONES.map((z, i) => (
            <span key={z.zone} style={{ background: ZONE_COLOR[z.zone], flexGrow: (ZONES[i + 1]?.minM ?? MAX_DEPTH_M) - z.minM }} />
          ))}
        </div>
        <span className="absolute -left-1 h-[6px] w-6 bg-yellow shadow-[0_0_0_2px_var(--color-ink)]" style={{ top: `calc(${(n / MAX_DEPTH_M) * 100}% - 3px)` }} />
      </div>
    </aside>
  );
}
