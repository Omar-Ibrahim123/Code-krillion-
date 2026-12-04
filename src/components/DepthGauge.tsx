"use client";

import { MAX_DEPTH_M, ZONES } from "@/src/config/game";
import { zoneForDepth } from "@/src/engine/rarity";
import { fmtNum, zoneInfo } from "./lib/format";

/**
 * Depth gauge. Desktop: a thin vertical line along the right edge, 0 → 10,800 m, with zone ticks
 * and a glowing marker. Below 1024 px it lies flat under the header.
 */
export function DepthGauge({ depthM }: { depthM: number }) {
  const pct = Math.min(100, Math.max(0, (depthM / MAX_DEPTH_M) * 100));
  const zone = zoneInfo(zoneForDepth(depthM));
  const style = { "--pos": `${pct}%` } as React.CSSProperties;
  return (
    <div
      role="meter"
      aria-label="Depth"
      aria-valuemin={0}
      aria-valuemax={MAX_DEPTH_M}
      aria-valuenow={depthM}
      aria-valuetext={`${fmtNum(depthM)} metres, ${zone.name}`}
      style={style}
      className={
        "pointer-events-none z-10 " +
        // mobile: flat bar under the header
        "relative mx-auto mt-4 h-10 w-[min(560px,calc(100%-2rem))] " +
        // desktop: fixed vertical line on the right
        "lg:fixed lg:top-[12vh] lg:right-[52px] lg:bottom-[8vh] lg:mx-0 lg:mt-0 lg:h-auto lg:w-10"
      }
    >
      {/* track */}
      <div className="absolute top-[30px] right-0 left-0 h-px bg-ink-dim/25 lg:top-0 lg:right-auto lg:bottom-0 lg:left-auto lg:right-[19px] lg:h-auto lg:w-px" />
      {/* travelled part */}
      <div
        className="absolute top-[30px] left-0 h-[2px] w-[var(--pos)] bg-cyan shadow-[0_0_8px_var(--cyan)] transition-[width,height] duration-[1200ms] ease-out lg:top-0 lg:left-auto lg:right-[18.5px] lg:h-[var(--pos)] lg:w-[2px]"
      />
      {/* zone ticks */}
      {ZONES.slice(1).map((z) => {
        const p = (z.minM / MAX_DEPTH_M) * 100;
        return (
          <span
            key={z.zone}
            title={`${z.name} from ${fmtNum(z.minM)} m`}
            style={{ "--tick": `${p}%` } as React.CSSProperties}
            className="absolute top-[26px] left-[var(--tick)] h-[9px] w-px bg-ink-dim/40 lg:top-[var(--tick)] lg:left-auto lg:right-[14px] lg:h-px lg:w-[11px]"
          />
        );
      })}
      {/* marker + readout */}
      <div
        data-testid="gauge-marker"
        className="absolute top-[30px] left-[var(--pos)] transition-[top,left] duration-[1200ms] ease-out lg:top-[var(--pos)] lg:left-auto lg:right-[19px]"
      >
        <span className="absolute -top-[7px] -left-[7px] block size-[14px] rounded-full bg-cyan shadow-[0_0_12px_var(--cyan)] lg:left-auto lg:-right-[7px]" />
        <span className="absolute -top-[30px] left-0 -translate-x-1/2 text-center whitespace-nowrap lg:top-[-18px] lg:right-[20px] lg:left-auto lg:translate-x-0 lg:text-right">
          <span data-testid="depth-number" className="block font-mono text-[13px] text-ink lg:text-sm">
            {fmtNum(depthM)} m
          </span>
          <span className="hidden text-[10px] tracking-[0.18em] text-ink-dim uppercase lg:block">{zone.name}</span>
        </span>
      </div>
    </div>
  );
}
