"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ResultsResponseSchema, type ResultsResponse } from "@/src/contracts/api";
import { RESULTS_MIN_PLAYERS_FOR_CURVE } from "@/src/config/game";
import type { ShareSlot } from "@/src/game/share";
import { AnswerRow } from "./AnswerList";
import { Countdown } from "./Countdown";
import { DepthCurve } from "./DepthCurve";
import { Header } from "./Header";
import { apiFetch } from "./lib/api";
import { fmtDate, fmtNum, zoneInfo } from "./lib/format";
import { Scene } from "./Scene";
import { ShareButton } from "./ShareButton";

/** Results for a date: how far you fell, the curve, and your six answers against everyone else's. */
export function ResultsView({ date }: { date: string }) {
  const router = useRouter();
  const [d, setData] = useState<ResultsResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void (async () => {
      const r = await apiFetch(`/api/results/${encodeURIComponent(date)}`, ResultsResponseSchema);
      if (!live) return;
      if (r.ok) setData(r.data);
      else if (r.status === 403) router.replace("/");
      else setErr(r.error);
    })();
    return () => {
      live = false;
    };
  }, [date, router]);

  if (!d) {
    return (
      <Scene depth={0} hideBug>
        <Header />
        <main className="flex flex-1 items-center justify-center p-6">
          {err ? (
            <p role="alert" className="plate p-6">
              {err}{" "}
              <Link href="/" className="txt">
                Go to today
              </Link>
            </p>
          ) : null}
        </main>
      </Scene>
    );
  }

  const zone = zoneInfo(d.zone);
  const slots: ShareSlot[] = d.rows.map((r) =>
    r.yourAnswer ? { status: r.yourAnswer.status, tier: r.yourAnswer.tier, isPearl: r.yourAnswer.isPearl } : { status: "missing" },
  );
  // nobody beats everybody: they're one of the people
  const pct = d.percentile === null ? null : Math.min(99, Math.round(d.percentile));
  const headline = !d.played ? "How far people got" : d.estimated ? `Probably deeper than ${pct}% of people` : `Deeper than ${pct}% of people`;
  return (
    <Scene depth={d.played ? d.depthM : 0} bugAt={0.16}>
      <Header tag={d.played ? undefined : `Run #${d.number}`} />
      <main className="mx-auto w-full max-w-[1240px] px-3 pb-12 sm:px-6">
        <div className="mt-[9vh] mb-6 text-center">
          {d.played ? (
            <>
              <h1 data-testid="results-depth" className="sky text-[clamp(4.5rem,13vw,10rem)] leading-[0.85] [--o:4px] sm:[--o:6px]">
                {fmtNum(d.depthM)}
              </h1>
              <p className="sky mt-3 text-[clamp(1.5rem,3vw,2.25rem)] leading-tight">layers down, in {zone.name}</p>
              <p className="mt-4 inline-block bg-ink px-4 py-2 text-cream">{zone.verdict}</p>
            </>
          ) : (
            <h1 className="sky text-[clamp(2.4rem,6vw,4.5rem)]">{fmtDate(d.date)}</h1>
          )}
        </div>

        <div className="grid items-start gap-4 lg:grid-cols-2">
          <section className="plate p-5 sm:p-7" aria-labelledby="curve-h">
            <h2 id="curve-h" data-testid="percentile-label" className="mb-4 text-[30px]">
              {headline}
            </h2>
            <DepthCurve
              counts={d.distribution.counts}
              binSizeM={d.distribution.binSizeM}
              depthM={d.played ? d.depthM : null}
              medianM={d.medianM}
              label={`Curve of how deep people got. ${headline}.`}
            />
            <p className="mt-4 text-ink-2" data-testid="curve-note">
              {d.estimated
                ? `This curve is our estimate, from how well known each answer is. The real one takes over once ${RESULTS_MIN_PLAYERS_FOR_CURVE} people finish (${d.players} so far).`
                : `${fmtNum(d.players)} people finished${d.final ? "." : " so far. Scores settle at midnight UTC."}`}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              {d.played ? (
                <ShareButton number={d.number} depthM={d.depthM} slots={slots} />
              ) : (
                <Link href={`/archive/${d.date}`} className="btn btn-go">
                  Practise it
                </Link>
              )}
              <div className="text-right">
                {d.currentStreak > 0 ? (
                  <p>
                    {d.currentStreak} {d.currentStreak === 1 ? "day" : "days"} in a row
                  </p>
                ) : null}
                <Countdown target={d.nextRolloverAt} />
              </div>
            </div>
          </section>

          <section className="plate" aria-label="Your answers">
            <ol className="m-0 list-none p-1">
              {d.rows.map((r) => (
                <AnswerRow key={r.slot} row={r} />
              ))}
            </ol>
          </section>
        </div>
      </main>
    </Scene>
  );
}
