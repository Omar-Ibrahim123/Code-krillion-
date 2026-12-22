"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArchiveResponseSchema, type ArchiveResponse } from "@/src/contracts/api";
import { Header } from "./Header";
import { apiFetch } from "./lib/api";
import { fmtDate, fmtNum } from "./lib/format";
import { Scene } from "./Scene";

/** Past runs, newest first. Each can be replayed as practice. */
export function ArchiveView() {
  const [data, setData] = useState<ArchiveResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      const r = await apiFetch("/api/archive", ArchiveResponseSchema);
      if (r.ok) setData(r.data);
      else setErr(r.error);
    })();
  }, []);

  return (
    <Scene depth={5200} hideBug>
      <Header />
      <main className="mx-auto w-full max-w-[820px] px-3 pb-12">
        <div className="plate p-5 sm:p-8">
          <h1 className="text-[42px]">Archive</h1>
          <p className="mt-2">Replay a past run. Practice runs don&apos;t count towards anything.</p>
          {err ? (
            <p role="alert" className="mt-8 text-red">
              {err}
            </p>
          ) : !data ? null : data.days.length === 0 ? (
            <p className="mt-8">Nothing here yet. The first run turns up tomorrow, once today&apos;s is over.</p>
          ) : (
            <ul className="mt-6 list-none p-0" data-testid="archive-list">
              {data.days.map((d) => (
                <li key={d.date} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t-[3px] border-plate-lo py-4">
                  <div className="min-w-[14rem] flex-1">
                    <h2 className="text-[24px]">
                      #{d.number}, {fmtDate(d.date)}
                    </h2>
                    <p className="mt-1 text-ink-2">{d.depthM === null ? "Not played" : `${fmtNum(d.depthM)} layers down`}</p>
                  </div>
                  <Link href={`/results/${d.date}`} className="btn btn-sm">
                    Results
                  </Link>
                  <Link href={`/archive/${d.date}`} className="btn btn-sm">
                    Practise
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </Scene>
  );
}
