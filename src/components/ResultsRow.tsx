"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useId, useState } from "react";
import type { Answer, ResultsRow as Row } from "@/src/contracts/api";
import { TIER_LABEL } from "@/src/config/game";
import { TierCreature } from "@/src/theme";
import { fmtNum, fmtPct } from "./lib/format";

export function tierKey(a: Answer | null): keyof typeof TIER_LABEL {
  if (!a || a.status === "surfaced") return "surfaced";
  if (a.isPearl) return "pearl";
  return a.tier;
}

function saidIt(a: Answer, players: number): string {
  const count = Math.round(a.share * players);
  if (players > 0 && count <= 1) return "only you";
  return `${fmtPct(a.share)} said it`;
}

/** One prompt on the results screen. Expands to show what everyone else said. */
export function ResultsRow({ row, defaultOpen = false }: { row: Row; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const reduced = useReducedMotion();
  const panelId = useId();
  const a = row.yourAnswer;
  const tk = tierKey(a);
  const surfaced = !a || a.status === "surfaced";
  const maxShare = Math.max(...row.top.map((t) => t.share), 0.0001);

  return (
    <li data-testid="results-row" data-slot={row.slot} className={"border-b border-ink-dim/15 last:border-b-0 " + (open ? "bg-white/[0.03]" : "")}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className={
          "grid w-full grid-cols-[2.5rem_1fr_auto] items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-white/[0.04] focus-visible:-outline-offset-2 sm:px-6 " +
          (a?.isPearl ? "bg-gold/[0.05]" : "")
        }
      >
        <span title={TIER_LABEL[tk]} className="flex justify-center">
          <TierCreature tier={tk} size={34} title={TIER_LABEL[tk]} />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm text-ink-dim">
            {row.slot} · {row.prompt}
          </span>
          <span
            className={
              "mt-0.5 block truncate font-mono text-lg font-medium " + (a?.isPearl ? "text-gold" : surfaced ? "text-ink-dim" : "text-ink")
            }
          >
            {!a ? "Not dived" : surfaced ? "Surfaced" : a.isPearl ? `${a.display} · pearl` : a.display}
          </span>
        </span>
        <span className="text-right">
          <span className={"block font-mono text-lg " + (surfaced ? "text-ink-dim" : "text-cyan")}>
            +{fmtNum(a?.depthAddedM ?? 0)} m
          </span>
          <span className="block text-xs text-ink-dim">{a && !surfaced ? saidIt(a, row.players) : surfaced && a ? "0 m" : " "}</span>
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            id={panelId}
            key="panel"
            initial={reduced ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 sm:pl-[4.5rem] sm:pr-6">
              <h4 className="mb-3 text-xs tracking-[0.18em] text-ink-dim uppercase">What the shallows said</h4>
              {row.top.length ? (
                <ul className="grid gap-2">
                  {row.top.map((t) => (
                    <li key={t.display} className="grid grid-cols-[minmax(0,7.5rem)_1fr_3rem] items-center gap-3 text-sm">
                      <span className={"truncate font-mono " + (t.isPearl ? "text-gold" : "text-ink")} title={t.display}>
                        {t.display}
                      </span>
                      <span className="h-2 rounded-full bg-ink-dim/10">
                        <span
                          className={"block h-full rounded-full " + (t.isPearl ? "bg-gold/80" : "bg-[#3a9fae]")}
                          style={{ width: `${Math.max(2, (t.share / maxShare) * 100)}%` }}
                        />
                      </span>
                      <span className="text-right font-mono text-ink-dim">{fmtPct(t.share)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-dim">Nobody else down here yet.</p>
              )}
              <p className="mt-3 text-sm text-ink-dim">
                {fmtNum(row.uniqueCount)} {row.uniqueCount === 1 ? "answer" : "answers"} only one diver found · pearl:{" "}
                <span className="font-mono text-gold">{row.pearl}</span>
              </p>
              {row.funFact ? <p className="mt-2 text-sm leading-relaxed text-ink-dim italic">{row.funFact}</p> : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </li>
  );
}
