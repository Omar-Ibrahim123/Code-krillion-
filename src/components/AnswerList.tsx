"use client";

import { useId, useState } from "react";
import type { Answer, ResultsRow } from "@/src/contracts/api";
import { RESULTS_MIN_PLAYERS_FOR_CURVE, TIER_LABEL } from "@/src/config/game";
import { Sprite } from "@/src/world/Sprite";
import { fmtNum, fmtPct } from "./lib/format";
import type { TierName } from "./PlayStage";

export function tierOf(a: Answer | null): TierName {
  if (!a || a.status === "surfaced") return "surfaced";
  return a.isPearl ? "pearl" : a.tier;
}

function Line({ slot, prompt, a, players }: { slot: number; prompt: string; a: Answer | null; players?: number }) {
  const t = tierOf(a);
  const blank = t === "surfaced";
  // percentages mean nothing until a few people have answered
  const said = !a || blank || players === undefined || players < RESULTS_MIN_PLAYERS_FOR_CURVE ? null : Math.round(a.share * players) <= 1 ? "only you" : `${fmtPct(a.share)} said it`;
  return (
    <>
      <Sprite name={t} scale={3} className="shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block text-ink-2">
          {slot}. {prompt}
        </span>
        <span className="block font-display text-[24px] leading-tight break-words">{!a || blank ? "No answer" : a.display}</span>
        <span className="block">
          {TIER_LABEL[t]}
          {said ? `, ${said}` : ""}
        </span>
      </span>
      <span className="font-display text-[26px] leading-none">{fmtNum(a?.depthAddedM ?? 0)}</span>
    </>
  );
}

const rowCls = "flex w-full items-center gap-4 p-3 text-left sm:px-5";

/** Practice version: just your answers. */
export function PlainRow(p: { slot: number; prompt: string; a: Answer | null }) {
  return (
    <li className={rowCls + " border-b-[3px] border-plate-lo last:border-b-0"}>
      <Line {...p} />
    </li>
  );
}

/** One question on the results screen. Opens to show what everyone else said. */
export function AnswerRow({ row }: { row: ResultsRow }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const max = Math.max(...row.top.map((t) => t.share), 0.0001);
  return (
    <li data-testid="results-row" data-slot={row.slot} className="border-b-[3px] border-plate-lo last:border-b-0">
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className={rowCls + " cursor-pointer hover:bg-cream"}>
        <Line slot={row.slot} prompt={row.prompt} a={row.yourAnswer} players={row.players} />
        <svg width="14" height="14" viewBox="0 0 7 7" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true" className="shrink-0">
          <path d={open ? "M0 3h7v1H0z" : "M0 3h7v1H0zM3 0h1v7H3z"} />
        </svg>
      </button>
      {open ? (
        <div id={id} className="inset mx-3 mb-4 p-5 sm:mx-5">
          <p>
            Easter egg: <strong className="font-display text-[20px]">{row.pearl}</strong>
          </p>
          {row.funFact ? <p className="mt-1">{row.funFact}</p> : null}
          {row.top.length ? (
            <ul className="mt-4 grid gap-1.5">
              {row.top.map((t) => (
                <li key={t.display} className="grid grid-cols-[minmax(0,11rem)_1fr_3.2rem] items-center gap-3">
                  <span className="truncate" title={t.display}>
                    {t.display}
                  </span>
                  <span className={"h-3 " + (t.isPearl ? "bg-yellow" : "bg-blue")} style={{ width: `${Math.max(3, (t.share / max) * 100)}%` }} />
                  <span className="text-right">{fmtPct(t.share)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </li>
  );
}
