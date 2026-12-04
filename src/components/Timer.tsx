"use client";

import { useEffect, useRef, useState } from "react";
import { fmtClock } from "./lib/format";

const WARN_MS = 5_000;

/**
 * Minimal countdown: a thin centred line that shrinks to nothing, plus a small 0:14.
 * Turns coral in the last 5 s. `deadline` is a local epoch ms (already skew-corrected).
 * Calls onWarnSecond once per whole second inside the warning window, and onExpire once.
 */
export function Timer({
  deadline,
  totalMs,
  frozen,
  onWarnSecond,
  onExpire,
}: {
  deadline: number | null;
  totalMs: number;
  frozen?: boolean;
  onWarnSecond?: (secondsLeft: number) => void;
  onExpire?: () => void;
}) {
  const lineRef = useRef<HTMLDivElement>(null);
  const [left, setLeft] = useState<number>(totalMs);
  const cb = useRef({ onWarnSecond, onExpire });
  useEffect(() => {
    cb.current = { onWarnSecond, onExpire };
  });

  useEffect(() => {
    if (deadline === null || frozen) return;
    let raf = 0;
    let lastSec = -1;
    let fired = false;
    let lastState = -1;
    const step = () => {
      const remaining = Math.max(0, deadline - Date.now());
      if (lineRef.current) lineRef.current.style.transform = `scaleX(${Math.min(1, remaining / totalMs)})`;
      const sec = Math.ceil(remaining / 1000);
      if (sec !== lastState) {
        lastState = sec;
        setLeft(remaining);
      }
      if (remaining > 0 && remaining <= WARN_MS && sec !== lastSec) {
        lastSec = sec;
        cb.current.onWarnSecond?.(sec);
      }
      if (remaining <= 0) {
        if (!fired) {
          fired = true;
          cb.current.onExpire?.();
        }
        return;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    // rAF stalls in hidden tabs; a slow interval still catches expiry.
    const backup = window.setInterval(() => {
      if (!fired && Date.now() >= deadline) {
        fired = true;
        setLeft(0);
        cb.current.onExpire?.();
      }
    }, 500);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(backup);
    };
  }, [deadline, totalMs, frozen]);

  const shown = deadline === null ? totalMs : left;
  const warn = deadline !== null && shown <= WARN_MS;
  return (
    <div className="flex w-full items-center gap-3" data-testid="timer" data-remaining-ms={Math.round(shown)}>
      <div className="relative h-[2px] flex-1 overflow-hidden rounded-full bg-ink-dim/10">
        <div
          ref={lineRef}
          className={"absolute inset-0 origin-center rounded-full " + (warn ? "bg-coral" : "bg-ink-dim/45")}
          style={{ transform: `scaleX(${Math.min(1, shown / totalMs)})` }}
        />
      </div>
      <span
        role="timer"
        aria-label={`${Math.ceil(shown / 1000)} seconds left`}
        className={"w-10 text-right font-mono text-[13px] tabular-nums " + (warn ? "text-coral" : "text-ink-dim/80")}
      >
        {fmtClock(shown)}
      </span>
    </div>
  );
}
