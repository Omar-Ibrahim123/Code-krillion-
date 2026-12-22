"use client";

import { useState } from "react";
import { shareText, type ShareSlot } from "@/src/game/share";

/** Copies the spoiler-free share text (depth, zone, one emoji per question). Uses the share sheet on touch devices. */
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
    <div>
      <button type="button" data-testid="share-button" onClick={() => void onClick()} className="btn btn-go">
        <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Copy it below" : "Copy result"}</span>
      </button>
      {fallback ? (
        <textarea readOnly value={fallback} aria-label="Share text" onFocus={(e) => e.currentTarget.select()} className="inset mt-3 h-28 w-full p-4" />
      ) : null}
    </div>
  );
}
