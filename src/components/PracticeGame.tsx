"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { PracticeResponseSchema, type PracticeResponse } from "@/src/contracts/api";
import { zoneForDepth } from "@/src/engine/rarity";
import { PlainRow } from "./AnswerList";
import { Header } from "./Header";
import { apiFetch } from "./lib/api";
import { fmtDate, fmtNum, zoneInfo } from "./lib/format";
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
    <Scene depth={0} perched>
      <Header tag="Practice" />
      <main className="flex flex-1 items-center justify-center p-6">
        {err ? (
          <p role="alert" className="plate p-6">
            {err}{" "}
            <Link href="/archive" className="txt">
              Back to the archive
            </Link>
          </p>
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
    <Scene depth={depthM} perched={stage.phase === "begin"} bugAt={finished ? 0.16 : undefined}>
      <Header tag="Practice" bare={stage.phase === "begin"} playing={stage.phase !== "begin" && !finished} />
      {finished ? (
        <Summary data={data} depth={depthM} log={practiceLog} />
      ) : (
        <PlayStage {...stage} beginTitle={`Run #${data.number}, ${fmtDate(data.date)}`} beginNote="Practice. Nothing gets saved." />
      )}
    </Scene>
  );
}

function Summary({ data, depth, log }: { data: PracticeResponse; depth: number; log: PracticeEntry[] }) {
  return (
    <main className="mx-auto w-full max-w-[720px] px-3 pb-12">
      <div className="mt-[9vh] mb-6 text-center">
        <h1 data-testid="practice-depth" className="sky text-[clamp(4.5rem,13vw,9rem)] leading-[0.85] [--o:5px]">
          {fmtNum(depth)}
        </h1>
        <p className="sky mt-3 text-[clamp(1.5rem,3vw,2.25rem)]">layers down, in {zoneInfo(zoneForDepth(depth)).name}</p>
      </div>
      <ol className="plate list-none p-1">
        {data.prompts.map((p) => (
          <PlainRow key={p.slot} slot={p.slot} prompt={p.text} a={log.find((x) => x.slot === p.slot)?.answer ?? null} />
        ))}
      </ol>
      <div className="mt-4 flex flex-wrap gap-2">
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
