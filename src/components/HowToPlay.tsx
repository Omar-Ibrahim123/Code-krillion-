"use client";

import { useEffect, useRef } from "react";
import { ANSWER_TIME_MS, PROMPTS_PER_DAY, TIER_LABEL, ZONES } from "@/src/config/game";
import { Panel } from "./Panel";
import { Sprite } from "@/src/world/Sprite";
import type { TierName } from "./PlayStage";

export const HOW_TO_PLAY_SEEN_KEY = "coredump:how-to-play-seen";

const TIERS: { tier: TierName; note: string }[] = [
  { tier: "common", note: "a quarter of people say it" },
  { tier: "uncommon", note: "1 in 10" },
  { tier: "rare", note: "1 in 30" },
  { tier: "deep", note: "1 in 100" },
  { tier: "unique", note: "almost nobody" },
  { tier: "pearl", note: "one per question, hand picked, full marks" },
];

export function HowToPlay() {
  return (
    <div className="grid gap-4">
      <p>
        {PROMPTS_PER_DAY} coding questions a day, the same for everyone. You get {ANSWER_TIME_MS / 1000} seconds and one answer for each.
      </p>
      <p>Any correct answer drops the bug deeper into the computer. The fewer people who gave it, the further it falls.</p>
      <p>
        So &ldquo;Name a sorting algorithm&rdquo;: quicksort barely gets you off the desktop. Smoothsort, and you&apos;re gone. Spelling
        doesn&apos;t have to be perfect. Wrong answers cost you nothing but time.
      </p>
      <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {TIERS.map((t) => (
          <li key={t.tier} className="flex items-center gap-3">
            <Sprite name={t.tier} scale={4} className="shrink-0" />
            <span>
              <span className="block text-acc">{TIER_LABEL[t.tier]}</span>
              {t.note}
            </span>
          </li>
        ))}
      </ul>
      <p>
        On the way down: {ZONES.map((z) => z.name.toLowerCase()).join(", ")}. Nobody sees what you typed until all six are done.
      </p>
      <p className="hidden sm:block">
        <kbd>Enter</kbd> answers, <kbd>Tab</kbd> takes the suggestion, <kbd>Ctrl</kbd>+<kbd>Enter</kbd> skips, <kbd>Alt</kbd>+<kbd>M</kbd> is
        sound.
      </p>
    </div>
  );
}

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
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      aria-labelledby="how-h"
      className="m-auto max-h-[calc(100*var(--vh)-24px)] w-[min(940px,calc(100%-24px))] overflow-y-auto bg-transparent p-0 backdrop:bg-ink/60"
    >
      <Panel title={<span id="how-h">How to play</span>} body="p-5">
        <HowToPlay />
        <div className="sticky bottom-0 -mx-5 -mb-5 bg-bg px-5 pt-4 pb-4">
          <button type="button" className="btn btn-go" onClick={() => ref.current?.close()}>
            Got it
          </button>
        </div>
      </Panel>
    </dialog>
  );
}
