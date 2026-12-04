"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ResultsResponseSchema, type ResultsResponse } from "@/src/contracts/api";
import { PROMPTS_PER_DAY } from "@/src/config/game";
import type { ShareSlot } from "@/src/game/share";
import { Countdown } from "./Countdown";
import { DepthCurve } from "./DepthCurve";
import { NavHeader } from "./Header";
import { apiFetch } from "./lib/api";
import { fmtDate, fmtM, fmtNum, ZONE_ACCENT, zoneInfo, zoneVerdict } from "./lib/format";
import { ResultsRow } from "./ResultsRow";
import { Scene } from "./Scene";
import { ShareButton } from "./ShareButton";
import { StatCard } from "./StatCard";

const HADAL_GRADE = new Set(["rare", "deep", "unique"]);

export const panelCls = "rounded-3xl border border-[#2b3160]/80 bg-[#0a0d22]/72 backdrop-blur-[2px]";

/** Results for a date: your depth, the curve, the six answers and everyone else's. */
export function ResultsView({ date }: { date: string }) {
  const router = useRouter();
  const reduced = useReducedMotion();
  const [data, setData] = useState<ResultsResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void (async () => {
      const r = await apiFetch(`/api/results/${encodeURIComponent(date)}`, ResultsResponseSchema);
      if (!live) return;
      if (r.ok) setData(r.data);
      else if (r.status === 403) router.replace("/");
      else setErr(r.status === 404 ? "No dive on that date. The ocean was closed." : r.error);
    })();
    return () => {
      live = false;
    };
  }, [date, router]);

  const d = data;
  const zone = d ? zoneInfo(d.zone) : null;
  const hadalGrade = d
    ? d.rows.filter((r) => r.yourAnswer && r.yourAnswer.status === "valid" && (r.yourAnswer.isPearl || HADAL_GRADE.has(r.yourAnswer.tier))).length
    : 0;
  const slots: ShareSlot[] = d
    ? d.rows.map((r) =>
        r.yourAnswer ? { status: r.yourAnswer.status, tier: r.yourAnswer.tier, isPearl: r.yourAnswer.isPearl } : { status: "missing" },
      )
    : [];
  const percentileLabel = !d
    ? " "
    : d.players <= 1
      ? "First diver down today"
      : d.percentile === null
        ? "Deeper than —"
        : `Deeper than ${Math.round(d.percentile)}% of divers`;
  const isToday = d ? !d.final : true;

  return (
    <Scene depthM={d?.played ? d.depthM : 0}>
      <NavHeader
        sub={
          d ? (
            <>
              #{d.number} · results · <span className={d.final ? "text-ink-dim" : "text-cyan"}>{d.final ? "final" : "live"}</span>
            </>
          ) : (
            "results"
          )
        }
      />
      <main className="mx-auto grid w-full max-w-[1400px] grid-cols-1 gap-8 px-4 pt-8 pb-16 sm:px-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-12 lg:px-12 lg:pt-10">
        {err ? (
          <p role="alert" className="col-span-full py-24 text-center text-xl text-ink-dim">
            {err}
          </p>
        ) : null}

        {/* left column */}
        <section aria-label="Your dive" className={err ? "hidden" : ""}>
          <p className="text-sm tracking-[0.25em] text-violet uppercase">
            {d && !d.played ? `Dive #${d.number} · ${fmtDate(d.date)}` : "You reached"}
          </p>
          <motion.p
            data-testid="results-depth"
            initial={reduced || !d ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mt-1 font-mono text-[clamp(3.5rem,8.6vw,8.25rem)] leading-[1.05] font-medium tracking-tight text-ink drop-shadow-[0_0_28px_rgb(200_230_255/0.35)]"
          >
            {d ? (d.played ? fmtM(d.depthM) : "Not dived") : " "}
          </motion.p>
          <p className="mt-1 min-h-[2.4rem] font-display text-[clamp(1.6rem,2.4vw,2.25rem)] font-semibold" style={{ color: zone && d?.played ? ZONE_ACCENT[zone.zone] : undefined }}>
            {d?.played && zone ? zone.name : " "}
          </p>
          <p className="mt-1 min-h-[1.75rem] text-lg text-ink-dim">
            {d ? (d.played ? zoneVerdict(d.zone, d.depthM) : "You skipped this one. Practice it from the archive.") : " "}
          </p>

          <div className={`${panelCls} mt-8 px-5 pt-6 pb-5 sm:px-8 sm:pt-8`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 data-testid="percentile-label" className="font-display text-[clamp(1.3rem,2vw,1.75rem)] font-semibold text-cyan">
                {d?.played ? percentileLabel : d ? `${fmtNum(d.players)} divers went down` : " "}
              </h2>
              <p className="text-sm text-ink-dim">
                {d
                  ? `${fmtNum(d.players)} ${d.players === 1 ? "diver" : "divers"} finished${isToday ? " today" : ""} · ${d.final ? "final" : "live until 00:00 UTC"}`
                  : " "}
              </p>
            </div>
            <div className="mt-8">
              {d ? (
                <DepthCurve
                  counts={d.distribution.counts}
                  binStartM={d.distribution.binStartM}
                  binSizeM={d.distribution.binSizeM}
                  depthM={d.played ? d.depthM : null}
                  medianM={d.medianM}
                  players={d.players}
                />
              ) : (
                <div className="h-[calc(clamp(170px,18vw,270px)+3.5rem)]" />
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard value={d?.medianM != null ? fmtM(d.medianM) : "—"} label={d && !isToday ? "median" : "today's median"} />
            <StatCard value={d ? `${d.currentStreak} ${d.currentStreak === 1 ? "day" : "days"}` : "—"} label="your streak" />
            <StatCard
              value={d ? `${hadalGrade} / ${PROMPTS_PER_DAY}` : "—"}
              label="Hadal-grade answers"
              hint="Answers that scored Rare, Deep cut, Unique or Pearl"
            />
          </div>
        </section>

        {/* right column */}
        <section aria-label="Your answers" className={err ? "hidden" : "lg:pt-1"}>
          <ol className={`${panelCls} overflow-hidden`}>
            {d
              ? d.rows.map((r) => <ResultsRow key={r.slot} row={r} />)
              : Array.from({ length: PROMPTS_PER_DAY }, (_, i) => (
                  <li key={i} className="h-[4.6rem] border-b border-ink-dim/15 last:border-b-0" aria-hidden="true" />
                ))}
          </ol>
          <div className="mt-6 flex flex-col gap-4 sm:flex-row">
            {d && d.played ? <ShareButton number={d.number} depthM={d.depthM} slots={slots} /> : <div className="flex-1" />}
            {d ? <Countdown target={d.nextRolloverAt} /> : <div className="min-h-[4.25rem] w-44" />}
          </div>
          {d && !d.final ? (
            <p className="mt-4 text-sm text-ink-dim">Scores are live. They settle at 00:00 UTC when the last divers are in.</p>
          ) : null}
        </section>
      </main>
    </Scene>
  );
}
