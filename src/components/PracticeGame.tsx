"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PracticeResponseSchema, type PracticeResponse } from "@/src/contracts/api";
import { TIER_LABEL } from "@/src/config/game";
import { zoneForDepth } from "@/src/engine/rarity";
import { TierCreature } from "@/src/theme";
import { PlayHeader } from "./Header";
import { apiFetch } from "./lib/api";
import { fmtDate, fmtM, fmtNum, ZONE_ACCENT, zoneInfo } from "./lib/format";
import { PlayStage } from "./PlayStage";
import { tierKey } from "./ResultsRow";
import { Scene } from "./Scene";
import { useDiveGame, type PracticeEntry } from "./useDiveGame";

/** Archive practice: a past dive's six prompts, same clock, scored against that day. Nothing is stored. */
export function PracticeGame({ date }: { date: string }) {
  const [data, setData] = useState<PracticeResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void (async () => {
      const r = await apiFetch(`/api/practice/${encodeURIComponent(date)}`, PracticeResponseSchema);
      if (!live) return;
      if (r.ok) setData(r.data);
      else setErr(r.status === 404 ? "No past dive on that date." : r.error);
    })();
    return () => {
      live = false;
    };
  }, [date]);

  if (!data) {
    return (
      <Scene depthM={0}>
        <PlayHeader extra={<PracticeTag />} />
        <main className="flex flex-1 flex-col items-center justify-center gap-6 px-4 text-center">
          <p className="text-xl text-ink-dim" role={err ? "alert" : "status"}>
            {err ?? "Fetching an old dive…"}
          </p>
          {err ? (
            <Link href="/archive" className="text-cyan underline underline-offset-4">
              Back to the archive
            </Link>
          ) : null}
        </main>
      </Scene>
    );
  }
  return <PracticeInner data={data} />;
}

function PracticeTag() {
  return <span className="font-mono text-sm text-violet">practice</span>;
}

function PracticeInner({ data }: { data: PracticeResponse }) {
  const mode = useMemo(() => ({ kind: "practice" as const, data }), [data]);
  const { stage, depthM, scatterKey, practiceLog } = useDiveGame(mode);

  return (
    <Scene depthM={depthM} scatterKey={scatterKey}>
      <PlayHeader extra={<PracticeTag />} />
      {stage.phase === "done" ? (
        <PracticeSummary data={data} depthM={depthM} log={practiceLog} />
      ) : (
        <PlayStage
          {...stage}
          beginTitle={`Practice: Dive #${data.number}`}
          beginNote={`${fmtDate(data.date)}. Scored against that day's divers. Nothing is saved, so dive freely.`}
        />
      )}
    </Scene>
  );
}

function PracticeSummary({ data, depthM, log }: { data: PracticeResponse; depthM: number; log: PracticeEntry[] }) {
  const zone = zoneInfo(zoneForDepth(depthM));
  return (
    <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col px-4 pt-10 pb-16 sm:px-8">
      <p className="text-sm tracking-[0.25em] text-violet uppercase">Practice · Dive #{data.number}</p>
      <p data-testid="practice-depth" className="mt-1 font-mono text-[clamp(3rem,7vw,5.5rem)] leading-tight text-ink">
        {fmtM(depthM)}
      </p>
      <p className="font-display text-2xl font-semibold" style={{ color: ZONE_ACCENT[zone.zone] }}>
        {zone.name}
      </p>
      <p className="mt-1 text-ink-dim">Off the record. The leaderboard never saw this.</p>
      <ol className="mt-8 overflow-hidden rounded-3xl border border-[#2b3160]/80 bg-[#0a0d22]/72">
        {data.prompts.map((p) => {
          const e = log.find((x) => x.slot === p.slot);
          const a = e?.answer ?? null;
          const tk = tierKey(a);
          const surfaced = !a || a.status === "surfaced";
          return (
            <li key={p.slot} className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-4 border-b border-ink-dim/15 px-5 py-4 last:border-b-0">
              <TierCreature tier={tk} size={32} title={TIER_LABEL[tk]} />
              <span className="min-w-0">
                <span className="block truncate text-sm text-ink-dim">
                  {p.slot} · {p.text}
                </span>
                <span className={"block truncate font-mono text-lg " + (a?.isPearl ? "text-gold" : surfaced ? "text-ink-dim" : "text-ink")}>
                  {surfaced ? "Surfaced" : a.isPearl ? `${a.display} · pearl` : a.display}
                </span>
              </span>
              <span className={"font-mono text-lg " + (surfaced ? "text-ink-dim" : "text-cyan")}>+{fmtNum(a?.depthAddedM ?? 0)} m</span>
            </li>
          );
        })}
      </ol>
      <div className="mt-6 flex flex-wrap gap-4">
        <Link href={`/results/${data.date}`} className="rounded-xl border border-cyan/60 px-5 py-3 text-cyan transition hover:bg-cyan/10">
          See that day&apos;s results
        </Link>
        <Link href="/archive" className="rounded-xl px-5 py-3 text-ink-dim transition hover:text-ink">
          Back to the archive
        </Link>
      </div>
    </main>
  );
}
