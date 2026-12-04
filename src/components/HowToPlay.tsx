"use client";

import { useEffect, useRef } from "react";
import { ANSWER_TIME_MS, MAX_DEPTH_M, MAX_POINTS, METERS_PER_POINT, PROMPTS_PER_DAY } from "@/src/config/game";
import { fmtNum } from "./lib/format";

const SECS = Math.round(ANSWER_TIME_MS / 1000);

export const HOW_TO_PLAY_STEPS: readonly { title: string; body: React.ReactNode }[] = [
  {
    title: `${PROMPTS_PER_DAY} prompts, one dive`,
    body: <>Everyone gets the same {PROMPTS_PER_DAY} coding prompts today, in the same order: two easy, two medium, two hard.</>,
  },
  {
    title: `${SECS} seconds of air`,
    body: (
      <>
        The clock starts when the prompt appears. Lock one answer before it hits 0:00 or you surface with 0 m. Locked is
        locked. No take-backs.
      </>
    ),
  },
  {
    title: "Rare answers sink you",
    body: (
      <>
        The fewer divers who said it, the deeper you go, up to {fmtNum(MAX_POINTS * METERS_PER_POINT)} m a prompt.{" "}
        <span className="text-ink">
          Name a sorting algorithm. Bubble sort barely gets you wet. Timsort drops you a long way. Sleep sort is the
          pearl.
        </span>
      </>
    ),
  },
  {
    title: "Find the pearl, reach the trench",
    body: (
      <>
        Each prompt hides one pearl that always scores the max. Six answers add up to at most {fmtNum(MAX_DEPTH_M)} m.
        Results, and everyone else&apos;s answers, show up after your sixth. New dive at 00:00 UTC.
      </>
    ),
  },
];

export function HowToPlaySteps() {
  return (
    <ol className="grid gap-5">
      {HOW_TO_PLAY_STEPS.map((s, i) => (
        <li key={s.title} className="grid grid-cols-[2.25rem_1fr] gap-3">
          <span className="font-mono text-xl text-cyan" aria-hidden="true">
            {i + 1}
          </span>
          <div>
            <h3 className="font-display text-lg font-semibold text-ink">{s.title}</h3>
            <p className="mt-1 leading-relaxed text-ink-dim">{s.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export const HOW_TO_PLAY_SEEN_KEY = "trench.howto.seen";

/** Modal version (native <dialog>: focus trap and Esc for free). */
export function HowToPlayModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      aria-labelledby="howto-title"
      data-testid="howto-modal"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-auto w-[min(560px,calc(100vw-2rem))] rounded-2xl border border-ink-dim/20 bg-[#06131d]/95 p-0 text-ink shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <div className="p-6 sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <h2 id="howto-title" className="font-display text-2xl font-semibold">
            How to dive
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="-mt-1 rounded-md px-2 py-1 font-mono text-sm text-ink-dim hover:text-ink"
            aria-label="Close"
          >
            Esc
          </button>
        </div>
        <HowToPlaySteps />
        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="mt-8 w-full rounded-xl bg-cyan px-4 py-3 font-display text-lg font-semibold text-[#03201d] transition hover:brightness-110"
        >
          Got it
        </button>
      </div>
    </dialog>
  );
}
