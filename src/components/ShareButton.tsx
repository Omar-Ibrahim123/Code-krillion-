"use client";

import { useState } from "react";
import { shareText, type ShareSlot } from "@/src/game/share";

/** Copies the spoiler-free share text (depth, zone, one emoji per prompt). Uses the share sheet on touch devices. */
export function ShareButton({ number, depthM, slots }: { number: number; depthM: number; slots: ShareSlot[] }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const [fallback, setFallback] = useState<string | null>(null);

  const onClick = async () => {
    const text = shareText(number, depthM, slots, window.location.origin);
    const touch = window.matchMedia?.("(pointer: coarse)").matches;
    if (touch && typeof navigator.share === "function") {
      try {
        await navigator.share({ text });
        return;
      } catch {
        /* cancelled or blocked: fall through to clipboard */
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
      setFallback(null);
    } catch {
      setState("failed");
      setFallback(text);
    }
    window.setTimeout(() => setState("idle"), 2200);
  };

  return (
    <div className="flex-1">
      <button
        type="button"
        data-testid="share-button"
        onClick={() => void onClick()}
        className="h-full min-h-[4.25rem] w-full rounded-2xl bg-cyan px-6 font-display text-xl font-semibold text-[#03201d] shadow-[0_0_30px_-10px_var(--cyan)] transition hover:brightness-110 active:translate-y-px"
      >
        <span aria-live="polite">{state === "copied" ? "Copied. No spoilers." : state === "failed" ? "Copy it below" : "Share dive ↗"}</span>
      </button>
      {fallback ? (
        <textarea
          readOnly
          value={fallback}
          aria-label="Share text"
          onFocus={(e) => e.currentTarget.select()}
          className="mt-3 h-24 w-full rounded-xl border border-ink-dim/30 bg-black/30 p-3 font-mono text-sm text-ink"
        />
      ) : null}
    </div>
  );
}
