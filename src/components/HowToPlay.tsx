"use client";

import { useEffect, useRef } from "react";
import { ANSWER_TIME_MS, PROMPTS_PER_DAY, TIER_LABEL, ZONES } from "@/src/config/game";
import { Sprite } from "@/src/world/Sprite";
import type { TierName } from "./PlayStage";

export const HOW_TO_PLAY_SEEN_KEY = "baremetal:how-to-play-seen";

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
    <div className="grid gap-5">
      <p>
        {PROMPTS_PER_DAY} coding questions a day, the same for everyone. You get {ANSWER_TIME_MS / 1000} seconds and one answer for each.
      </p>
      <p>Any correct answer drops the bug deeper into the computer. The fewer people who gave it, the further it falls.</p>
      <p>
        So &ldquo;Name a sorting algorithm&rdquo;: Quicksort barely gets you through the lid. Smoothsort, and you&apos;re gone. Spelling
        doesn&apos;t have to be perfect. Wrong answers cost you nothing but time.
      </p>
      <ul className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
        {TIERS.map((t) => (
          <li key={t.tier} className="flex items-center gap-3">
            <Sprite name={t.tier} scale={3} className="shrink-0" />
            <span className="leading-tight">
              <span className="block font-display text-[21px] leading-none">{TIER_LABEL[t.tier]}</span>
              {t.note}
            </span>
          </li>
        ))}
      </ul>
      <p>
        On the way down: {ZONES.map((z) => z.name.replace("The ", "the ")).join(", ")}. Nobody sees what you typed until all six are done.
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
      className="plate m-auto max-h-[calc(100dvh-24px)] w-[min(680px,calc(100vw-24px))] overflow-y-auto p-6 text-ink backdrop:bg-ink/70 sm:p-8"
    >
      <h2 id="how-h" className="mb-5 text-[38px]">
        How to play
      </h2>
      <HowToPlay />
      <div className="mt-6">
        <button type="button" className="btn btn-go" onClick={() => ref.current?.close()}>
          Got it
        </button>
      </div>
    </dialog>
  );
}
