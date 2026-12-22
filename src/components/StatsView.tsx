"use client";

import { useEffect, useState } from "react";
import { StatsResponseSchema, type StatsResponse } from "@/src/contracts/api";
import { MAX_DEPTH_M, TIER_LABEL, ZONES } from "@/src/config/game";
import { zoneForDepth } from "@/src/engine/rarity";
import { Sprite } from "@/src/world/Sprite";
import { Header } from "./Header";
import { apiFetch } from "./lib/api";
import { fmtDate, fmtNum, ZONE_COLOR } from "./lib/format";
import type { TierName } from "./PlayStage";
import { Scene } from "./Scene";

const TIERS: TierName[] = ["common", "uncommon", "rare", "deep", "unique", "pearl", "surfaced"];

function Fact({ value, label, testId }: { value: string; label: string; testId?: string }) {
  return (
    <div>
      <dd data-testid={testId} className="m-0 font-display text-[40px] leading-none">
        {value}
      </dd>
      <dt className="mt-1">{label}</dt>
    </div>
  );
}

/** Your own numbers: totals, the last two weeks, and what kind of answers you give. */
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

  const maxTier = Math.max(1, ...TIERS.map((t) => s?.tierCounts[t] ?? 0));
  return (
    <Scene depth={s ? Math.max(2600, s.bestDepthM) : 2600} hideBug>
      <Header />
      <main className="mx-auto w-full max-w-[980px] px-3 pb-12">
        <div className="plate p-5 sm:p-8">
          <h1 className="text-[42px]">Your stats</h1>
          {err ? (
            <p role="alert" className="mt-6 text-red">
              {err}
            </p>
          ) : !s ? null : (
            <>
              {s.played === 0 ? <p className="mt-2">Finish a run and this fills up.</p> : null}
              <dl className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-5">
                <Fact testId="stat-played" value={fmtNum(s.played)} label="runs" />
                <Fact value={fmtNum(s.currentStreak)} label="current streak" />
                <Fact value={fmtNum(s.bestStreak)} label="best streak" />
                <Fact value={fmtNum(s.avgDepthM)} label="average depth" />
                <Fact value={fmtNum(s.bestDepthM)} label="deepest" />
              </dl>

              <h2 className="mt-10 mb-3 text-[26px]">Last 14 days</h2>
              {/* bars hang down from the top: deeper is lower */}
              <ol className="inset grid h-52 list-none grid-cols-14 gap-1 p-3 sm:gap-2" data-testid="last14">
                {s.last14.map((d) => (
                  <li key={d.date} className="flex flex-col" title={`${fmtDate(d.date)}: ${d.depthM === null ? "no run" : fmtNum(d.depthM)}`}>
                    <span className="text-center text-[13px] text-ink-2">{Number(d.date.slice(8))}</span>
                    <span className="relative mt-1 block flex-1 border-t-[3px] border-ink">
                      {d.depthM === null ? null : (
                        <span
                          className="block border-x-[3px] border-b-[3px] border-ink"
                          style={{ height: `${Math.max(5, (d.depthM / MAX_DEPTH_M) * 100)}%`, background: ZONE_COLOR[zoneForDepth(d.depthM)] }}
                        />
                      )}
                    </span>
                  </li>
                ))}
              </ol>

              <div className="mt-10 grid gap-10 sm:grid-cols-2">
                <section>
                  <h2 className="mb-3 text-[26px]">Your answers</h2>
                  <ul className="grid list-none gap-2 p-0">
                    {TIERS.map((t) => (
                      <li key={t} className="grid grid-cols-[36px_9rem_1fr_2rem] items-center gap-2">
                        <Sprite name={t} scale={2} />
                        <span>{TIER_LABEL[t]}</span>
                        <span className="h-3 bg-blue" style={{ width: `${((s.tierCounts[t] ?? 0) / maxTier) * 100}%` }} />
                        <span className="text-right">{s.tierCounts[t] ?? 0}</span>
                      </li>
                    ))}
                  </ul>
                </section>
                <section>
                  <h2 className="mb-3 text-[26px]">Where you landed</h2>
                  <ul className="grid list-none gap-2 p-0">
                    {ZONES.map((z) => (
                      <li key={z.zone} className="flex items-center gap-3">
                        <span className="h-6 w-6 border-[3px] border-ink" style={{ background: ZONE_COLOR[z.zone] }} />
                        <span className="flex-1">{z.name}</span>
                        <span>{s.zoneCounts[z.zone] ?? 0}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            </>
          )}
        </div>
      </main>
    </Scene>
  );
}
