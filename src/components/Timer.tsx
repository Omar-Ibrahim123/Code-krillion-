"use client";

import { useEffect, useRef, useState } from "react";

const WARN_S = 5;

/**
 * One block per second, going out one at a time; the last five are red.
 * `deadline` is a local epoch ms (already skew-corrected). Calls onWarnSecond once per whole
 * second at the end, and onExpire once.
 */
export function Timer({
  deadline,
  totalMs,
  onWarnSecond,
  onExpire,
}: {
  deadline: number | null;
  totalMs: number;
  onWarnSecond?: (secondsLeft: number) => void;
  onExpire?: () => void;
}) {
  const total = Math.round(totalMs / 1000);
  const [left, setLeft] = useState(total);
  const cb = useRef({ onWarnSecond, onExpire });
  useEffect(() => {
    cb.current = { onWarnSecond, onExpire };
  });

  useEffect(() => {
    if (deadline === null) return;
    let shown = -1;
    let fired = false;
    const tick = () => {
      const s = Math.max(0, Math.min(total, Math.ceil((deadline - Date.now()) / 1000)));
      if (s !== shown) {
        shown = s;
        setLeft(s);
        if (s > 0 && s <= WARN_S) cb.current.onWarnSecond?.(s);
      }
      if (s <= 0 && !fired) {
        fired = true;
        cb.current.onExpire?.();
      }
    };
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [deadline, total]);

  const warn = left <= WARN_S;
  return (
    <div className="flex items-center gap-3" data-testid="timer" data-seconds={left}>
      <div className="inset grid h-6 flex-1 gap-[3px] p-[6px]" style={{ gridTemplateColumns: `repeat(${total}, 1fr)` }} aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={i < left ? (warn ? "bg-red" : "bg-blue") : ""} />
        ))}
      </div>
      <span
        role="timer"
        aria-label={`${left} seconds left`}
        className={"w-8 text-right font-display text-[26px] leading-none " + (warn ? "text-red" : "")}
      >
        {left}
      </span>
    </div>
  );
}
