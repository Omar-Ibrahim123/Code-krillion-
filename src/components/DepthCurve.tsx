"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useId, useMemo } from "react";
import { MAX_DEPTH_M, RESULTS_MIN_PLAYERS_FOR_CURVE, ZONES } from "@/src/config/game";
import { smooth } from "@/src/game/distribution";
import { fmtNum, ZONE_BAND } from "./lib/format";

const W = 760;
const H = 230;
const TOP = 18;
const BOTTOM = H - 2;

/** Catmull-Rom through evenly spaced values, sampled at t ∈ [0, n-1]. */
function cr(vals: number[], t: number): number {
  const n = vals.length;
  if (n === 0) return 0;
  const i = Math.max(0, Math.min(n - 2, Math.floor(t)));
  const u = Math.max(0, Math.min(1, t - i));
  const p0 = vals[Math.max(0, i - 1)];
  const p1 = vals[i];
  const p2 = vals[Math.min(n - 1, i + 1)];
  const p3 = vals[Math.min(n - 1, i + 2)];
  const u2 = u * u;
  const u3 = u2 * u;
  return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
}

const xOf = (m: number) => (Math.min(MAX_DEPTH_M, Math.max(0, m)) / MAX_DEPTH_M) * W;
const pctOf = (m: number) => `${(Math.min(MAX_DEPTH_M, Math.max(0, m)) / MAX_DEPTH_M) * 100}%`;

const ZONE_SPANS = ZONES.map((z, i) => ({ ...z, maxM: ZONES[i + 1]?.minM ?? MAX_DEPTH_M }));
const TICKS = [0, ...ZONES.slice(1).map((z) => z.minM), MAX_DEPTH_M];

/**
 * Everyone's final depth today as a smooth bell: zone bands behind, the area left of you filled,
 * a dashed median and a glowing YOU marker. Labels are HTML so they stay readable on phones.
 */
export function DepthCurve({
  counts,
  binStartM,
  binSizeM,
  depthM,
  medianM,
  players,
}: {
  counts: number[];
  binStartM: number;
  binSizeM: number;
  depthM: number | null;
  medianM: number | null;
  players: number;
}) {
  const reduced = useReducedMotion();
  const uid = useId().replace(/:/g, "");
  const showCurve = players >= RESULTS_MIN_PLAYERS_FOR_CURVE && counts.length > 1;

  const geo = useMemo(() => {
    if (!showCurve) return null;
    const sm = smooth(counts);
    const max = Math.max(...sm, 1e-9) * 1.12;
    // value at a depth in metres, via bin centres
    const at = (m: number) => {
      const t = (m - binStartM) / binSizeM - 0.5;
      return Math.max(0, cr(sm, Math.max(0, Math.min(sm.length - 1, t))));
    };
    const yOf = (v: number) => BOTTOM - (v / max) * (BOTTOM - TOP);
    const pts: string[] = [];
    const steps = 190;
    for (let s = 0; s <= steps; s++) {
      const m = (s / steps) * MAX_DEPTH_M;
      pts.push(`${xOf(m).toFixed(1)},${yOf(at(m)).toFixed(1)}`);
    }
    const line = `M${pts.join(" L")}`;
    const area = `${line} L${W},${BOTTOM} L0,${BOTTOM} Z`;
    return { line, area, yAt: (m: number) => yOf(at(m)) };
  }, [showCurve, counts, binStartM, binSizeM]);

  const youX = depthM === null ? null : xOf(depthM);
  const youY = depthM !== null && geo ? geo.yAt(depthM) : BOTTOM;
  const anim = (delay: number) =>
    reduced
      ? { initial: false as const }
      : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: 0.8, delay, ease: "easeOut" as const } };

  return (
    <figure className="w-full" aria-label="Distribution of today's final depths">
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-[clamp(170px,18vw,270px)] w-full overflow-visible" preserveAspectRatio="none" role="img" aria-labelledby={`${uid}-t`}>
          <title id={`${uid}-t`}>
            {showCurve
              ? `Final depths of ${fmtNum(players)} divers.${medianM !== null ? ` Median ${fmtNum(medianM)} m.` : ""}${depthM !== null ? ` You: ${fmtNum(depthM)} m.` : ""}`
              : "Zone bands with your depth marked."}
          </title>
          <defs>
            <linearGradient id={`${uid}-fill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--cyan)" stopOpacity="0.32" />
              <stop offset="100%" stopColor="var(--cyan)" stopOpacity="0.06" />
            </linearGradient>
            {youX !== null ? (
              <clipPath id={`${uid}-left`}>
                <rect x="0" y="0" width={youX} height={H} />
              </clipPath>
            ) : null}
            <filter id={`${uid}-glow`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {ZONE_SPANS.map((z) => (
            <rect key={z.zone} x={xOf(z.minM)} y={0} width={xOf(z.maxM) - xOf(z.minM)} height={BOTTOM} fill={ZONE_BAND[z.zone]}>
              <title>{`${z.name}: ${fmtNum(z.minM)}–${fmtNum(z.maxM)} m`}</title>
            </rect>
          ))}
          <line x1={0} x2={W} y1={BOTTOM} y2={BOTTOM} stroke="var(--ink-dim)" strokeOpacity="0.3" />

          {geo ? (
            <>
              {youX !== null ? <motion.path d={geo.area} fill={`url(#${uid}-fill)`} clipPath={`url(#${uid}-left)`} {...anim(0.2)} /> : null}
              <motion.path
                d={geo.line}
                fill="none"
                stroke="var(--cyan)"
                strokeWidth={2.5}
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
                initial={reduced ? false : { pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.1, ease: "easeOut" }}
              />
              {medianM !== null ? (
                <line
                  x1={xOf(medianM)}
                  x2={xOf(medianM)}
                  y1={geo.yAt(medianM)}
                  y2={BOTTOM}
                  stroke="var(--ink-dim)"
                  strokeOpacity="0.7"
                  strokeDasharray="4 5"
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}
            </>
          ) : null}

          {youX !== null ? (
            <motion.g data-testid="curve-marker" {...anim(0.6)} filter={`url(#${uid}-glow)`}>
              <line x1={youX} x2={youX} y1={TOP - 4} y2={BOTTOM} stroke="#f2fbfc" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
            </motion.g>
          ) : null}
        </svg>

        {/* round dot drawn in HTML so it stays round when the SVG stretches */}
        {youX !== null ? (
          <motion.span
            aria-hidden="true"
            {...anim(0.8)}
            className="absolute size-[14px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#f2fbfc] bg-[#bff8f0] shadow-[0_0_14px_#bff8f0]"
            style={{ left: `${(youX / W) * 100}%`, top: `${(youY / H) * 100}%` }}
          />
        ) : null}
        {youX !== null ? (
          <motion.span
            {...anim(0.6)}
            className="absolute top-0 -translate-x-1/2 -translate-y-[60%] rounded-full bg-[#eaf6f7] px-2.5 py-0.5 font-mono text-xs font-bold text-[#06131d] shadow-[0_0_12px_rgb(234_246_247/0.5)]"
            style={{ left: `${(youX / W) * 100}%` }}
          >
            YOU
          </motion.span>
        ) : null}
        {geo && medianM !== null ? (
          <span
            className="absolute bottom-1 ml-2 text-xs text-ink-dim"
            style={{ left: pctOf(medianM) }}
          >
            median
          </span>
        ) : null}
        {!showCurve ? (
          <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-ink-dim">
            The curve appears once more divers finish.
          </p>
        ) : null}
      </div>

      {/* zone names */}
      <div className="relative mt-3 hidden h-5 sm:block" aria-hidden="true">
        {ZONE_SPANS.map((z) => (
          <span
            key={z.zone}
            title={`${z.name}: ${fmtNum(z.minM)}–${fmtNum(z.maxM)} m`}
            className="absolute -translate-x-1/2 text-[13px] whitespace-nowrap text-ink-dim"
            style={{ left: pctOf((z.minM + z.maxM) / 2) }}
          >
            {z.zone === "hadal" ? z.short : z.name}
          </span>
        ))}
      </div>
      {/* depth ticks */}
      <div className="relative mt-2 h-5" aria-hidden="true">
        {TICKS.map((m, i) => (
          <span
            key={m}
            className={
              "absolute font-mono text-[11px] whitespace-nowrap text-ink-dim sm:text-xs " +
              (i === 0 ? "" : i === TICKS.length - 1 ? "-translate-x-full" : "-translate-x-1/2")
            }
            style={{ left: pctOf(m) }}
          >
            <span className="sm:hidden">{m === 0 ? "0" : `${m / 1000}k`}</span>
            <span className="hidden sm:inline">{fmtNum(m)} m</span>
          </span>
        ))}
      </div>
    </figure>
  );
}
