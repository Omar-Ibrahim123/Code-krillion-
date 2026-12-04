"use client";

import { useEffect, useState } from "react";
import { StatsResponseSchema, type StatsResponse } from "@/src/contracts/api";
import { MAX_DEPTH_M, TIER_LABEL, ZONES } from "@/src/config/game";
import { zoneForDepth } from "@/src/engine/rarity";
import { TierCreature, ZoneCreature } from "@/src/theme";
import { NavHeader } from "./Header";
import { apiFetch } from "./lib/api";
import { fmtDate, fmtM, fmtNum, ZONE_ACCENT } from "./lib/format";
import { Scene } from "./Scene";
import { StatCard } from "./StatCard";

const TIERS = ["common", "uncommon", "rare", "deep", "unique", "pearl", "surfaced"] as const;
const TIER_BAR: Record<(typeof TIERS)[number], string> = {
  common: "#4f9fae",
  uncommon: "#4fbfae",
  rare: "#6fa8ff",
  deep: "#9b7bff",
  unique: "#c08bff",
  pearl: "var(--gold)",
  surfaced: "rgb(182 212 217 / 0.45)",
};

const panel = "rounded-3xl border border-[#2b3160]/80 bg-[#0a0d22]/72 p-6 sm:p-7";

function Bars({ rows }: { rows: { key: string; icon: React.ReactNode; label: string; value: number; color: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="grid gap-3">
      {rows.map((r) => (
        <li key={r.key} className="grid grid-cols-[2rem_minmax(0,7.5rem)_1fr_2.5rem] items-center gap-3" title={`${r.label}: ${r.value}`}>
          <span className="flex justify-center">{r.icon}</span>
          <span className="truncate text-sm text-ink-dim">{r.label}</span>
          <span className="h-2.5 rounded-full bg-ink-dim/10">
            <span className="block h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: r.color }} />
          </span>
          <span className="text-right font-mono text-sm text-ink">{fmtNum(r.value)}</span>
        </li>
      ))}
    </ul>
  );
}

/** Personal logbook: totals, zone and tier tallies, and the last 14 days. */
export function StatsView() {
  const [s, setS] = useState<StatsResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const r = await apiFetch("/api/stats", StatsResponseSchema);
      if (r.ok) setS(r.data);
      else setErr(r.error);
    })();
  }, []);

  const dash = "—";
  return (
    <Scene depthM={s ? Math.min(s.bestDepthM, 4000) : 0}>
      <NavHeader sub="stats" />
      <main className="mx-auto w-full max-w-[1200px] px-4 pt-10 pb-16 sm:px-8 lg:px-12">
        <h1 className="font-display text-4xl font-bold text-ink">Logbook</h1>
        <p className="mt-2 text-ink-dim">{s && s.played === 0 ? "Empty. Go make some bubbles." : "Every dive you finished, minus the answers."}</p>
        {err ? (
          <p role="alert" className="mt-8 text-coral">
            {err}
          </p>
        ) : null}

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard testId="stat-played" value={s ? fmtNum(s.played) : dash} label="dives finished" />
          <StatCard value={s ? `${s.currentStreak}` : dash} label="current streak" />
          <StatCard value={s ? `${s.bestStreak}` : dash} label="best streak" />
          <StatCard value={s && s.played ? fmtM(s.avgDepthM) : dash} label="average depth" />
          <StatCard value={s && s.played ? fmtM(s.bestDepthM) : dash} label="deepest dive" />
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className={panel} aria-labelledby="zones-h">
            <h2 id="zones-h" className="mb-5 font-display text-lg font-semibold text-ink">
              Where you ended up
            </h2>
            <Bars
              rows={ZONES.map((z) => ({
                key: z.zone,
                icon: <ZoneCreature zone={z.zone} size={26} title={z.name} />,
                label: z.name,
                value: s?.zoneCounts[z.zone] ?? 0,
                color: ZONE_ACCENT[z.zone],
              }))}
            />
          </section>
          <section className={panel} aria-labelledby="tiers-h">
            <h2 id="tiers-h" className="mb-5 font-display text-lg font-semibold text-ink">
              How rare your answers were
            </h2>
            <Bars
              rows={TIERS.map((t) => ({
                key: t,
                icon: <TierCreature tier={t} size={26} title={TIER_LABEL[t]} />,
                label: TIER_LABEL[t],
                value: s?.tierCounts[t] ?? 0,
                color: TIER_BAR[t],
              }))}
            />
          </section>
        </div>

        <section className={`${panel} mt-6`} aria-labelledby="last14-h">
          <h2 id="last14-h" className="mb-5 font-display text-lg font-semibold text-ink">
            Last 14 days
          </h2>
          <ol className="grid h-48 grid-cols-14 items-end gap-1.5 sm:gap-3" data-testid="last14">
            {(s?.last14 ?? Array.from({ length: 14 }, (_, i) => ({ date: String(i), depthM: null }))).map((d) => {
              const h = d.depthM === null ? 0 : Math.max(3, (d.depthM / MAX_DEPTH_M) * 100);
              const z = d.depthM === null ? null : zoneForDepth(d.depthM);
              const label = d.depthM === null ? "no dive" : fmtM(d.depthM);
              const day = /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date.slice(8) : "";
              return (
                <li key={d.date} className="flex h-full flex-col items-center justify-end gap-2" title={day ? `${fmtDate(d.date)}: ${label}` : undefined}>
                  <span className="sr-only">{day ? `${fmtDate(d.date)}: ${label}` : ""}</span>
                  <span className="relative flex w-full flex-1 items-end justify-center">
                    {d.depthM === null ? (
                      <span className="block h-[2px] w-full max-w-7 rounded-full bg-ink-dim/25" />
                    ) : (
                      <span
                        className="block w-full max-w-7 rounded-t-md"
                        style={{ height: `${h}%`, background: z ? ZONE_ACCENT[z] : undefined, opacity: 0.85 }}
                      />
                    )}
                  </span>
                  <span className="font-mono text-[11px] text-ink-dim">{day}</span>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 text-xs text-ink-dim">Bar height is depth, 0 to {fmtNum(MAX_DEPTH_M)} m. Colour is the zone.</p>
        </section>
      </main>
    </Scene>
  );
}
