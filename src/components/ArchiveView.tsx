"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArchiveResponseSchema, type ArchiveResponse } from "@/src/contracts/api";
import { zoneForDepth } from "@/src/engine/rarity";
import { NavHeader } from "./Header";
import { apiFetch } from "./lib/api";
import { fmtDate, fmtM, ZONE_ACCENT, zoneInfo } from "./lib/format";
import { Scene } from "./Scene";

/** Past dives, newest first. Each can be replayed as practice. */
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
    <Scene depthM={1200}>
      <NavHeader sub="archive" />
      <main className="mx-auto w-full max-w-[1000px] px-4 pt-10 pb-16 sm:px-8">
        <h1 className="font-display text-4xl font-bold text-ink">Old dives</h1>
        <p className="mt-2 text-ink-dim">Replay any past dive against that day&apos;s crowd. Practice runs are never stored.</p>

        {err ? (
          <p role="alert" className="mt-10 text-coral">
            {err}
          </p>
        ) : !data ? (
          <p className="mt-10 text-ink-dim" role="status">
            Dredging the archive…
          </p>
        ) : data.days.length === 0 ? (
          <p className="mt-10 text-lg text-ink-dim">Nothing down here yet. Today is dive #1. Come back tomorrow.</p>
        ) : (
          <ul className="mt-8 grid gap-4" data-testid="archive-list">
            {data.days.map((d) => {
              const z = d.depthM === null ? null : zoneInfo(zoneForDepth(d.depthM));
              return (
                <li key={d.date} className="rounded-2xl border border-[#2b3160]/80 bg-[#0a0d22]/72 p-5 sm:p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                    <h2 className="font-display text-xl font-semibold text-ink">
                      Dive #{d.number} <span className="ml-2 text-base font-normal text-ink-dim">{fmtDate(d.date)}</span>
                    </h2>
                    <p className="font-mono text-ink">
                      {d.depthM === null ? (
                        <span className="text-ink-dim">not dived</span>
                      ) : (
                        <>
                          {fmtM(d.depthM)}{" "}
                          <span className="font-display text-sm" style={{ color: z ? ZONE_ACCENT[z.zone] : undefined }}>
                            {z?.name}
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                  <ol className="mt-3 grid gap-x-6 gap-y-1 text-sm text-ink-dim sm:grid-cols-2">
                    {d.prompts.map((p, i) => (
                      <li key={i} className="truncate" title={p}>
                        <span className="font-mono text-ink-dim/80">{i + 1}</span> · {p}
                      </li>
                    ))}
                  </ol>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Link
                      href={`/archive/${d.date}`}
                      className="rounded-xl bg-cyan/90 px-4 py-2 font-semibold text-[#03201d] transition hover:bg-cyan"
                    >
                      Practice dive
                    </Link>
                    <Link href={`/results/${d.date}`} className="rounded-xl border border-ink-dim/30 px-4 py-2 text-ink transition hover:border-ink-dim/60">
                      Results
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </Scene>
  );
}
