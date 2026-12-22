"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PracticeResponseSchema, type PracticeResponse } from "@/src/contracts/api";
import { zoneForDepth } from "@/src/engine/rarity";
import { PlainRow } from "./AnswerList";
import { Header } from "./Header";
import { apiFetch } from "./lib/api";
import { fmtDate, fmtNum, zoneInfo } from "./lib/format";
import { Panel } from "./Panel";
import { PlayStage } from "./PlayStage";
import { Scene } from "./Scene";
import { useDiveGame, type PracticeEntry } from "./useDiveGame";

/** A past run's six questions, same clock, scored against that day. Nothing is stored. */
export function PracticeGame({ date }: { date: string }) {
  const [data, setData] = useState<PracticeResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void (async () => {
      const r = await apiFetch(`/api/practice/${encodeURIComponent(date)}`, PracticeResponseSchema);
      if (!live) return;
      if (r.ok) setData(r.data);
      else setErr(r.error);
    })();
    return () => {
      live = false;
    };
  }, [date]);

  if (data) return <PracticeInner data={data} />;
  return (
    <Scene depth={0} hideBug>
      <Header tag="Practice" />
      <main className="flex flex-1 items-center justify-center p-6">
        {err ? (
          <Panel title="Error">
            <p role="alert">
              {err}{" "}
              <Link href="/archive" className="txt">
                Back to the archive
              </Link>
            </p>
          </Panel>
        ) : null}
      </main>
    </Scene>
  );
}

function PracticeInner({ data }: { data: PracticeResponse }) {
  const mode = useMemo(() => ({ kind: "practice" as const, data }), [data]);
  const { stage, depthM, practiceLog } = useDiveGame(mode);
  const finished = stage.phase === "done";
  return (
    <Scene depth={depthM} hideBug={stage.phase === "begin"} bugAt={finished ? 0.1 : undefined}>
      <Header tag="Practice" playing={stage.phase !== "begin" && !finished} slot={stage.slot} depth={stage.phase === "begin" ? undefined : depthM} />
      {finished ? (
        <Summary data={data} depth={depthM} log={practiceLog} />
      ) : (
        <PlayStage {...stage} beginTitle={`Run #${data.number}, ${fmtDate(data.date)}`} beginNote="Practice. Nothing gets saved." />
      )}
    </Scene>
  );
}

function Summary({ data, depth, log }: { data: PracticeResponse; depth: number; log: PracticeEntry[] }) {
  const zone = zoneInfo(zoneForDepth(depth));
  return (
    <main className="mx-auto w-full max-w-[820px] px-3 pb-10">
      <div className="mt-[calc(17*var(--vh))] mb-8 text-center">
        <h1 data-testid="practice-depth" className={"sky big" + (zone.zone === "raw" ? " solid" : "")}>
          {fmtNum(depth)}
        </h1>
        <p className="mt-5">
          <span className="strip inline-block">bytes deep, {zone.where}</span>
        </p>
      </div>
      <Panel skin={zone.zone} title="backtrace" right="latest first" body="">
        <ol className="m-0 list-none p-1 pt-2">
        {[...data.prompts].reverse().map((p) => (
          <PlainRow key={p.slot} slot={p.slot} prompt={p.text} a={log.find((x) => x.slot === p.slot)?.answer ?? null} />
        ))}
      </ol>
      </Panel>
      <div data-skin="desktop" className="mt-6 flex flex-wrap gap-4">
        <Link href={`/results/${data.date}`} className="btn btn-go">
          What others said
        </Link>
        <Link href="/archive" className="btn">
          Archive
        </Link>
      </div>
    </main>
  );
}
