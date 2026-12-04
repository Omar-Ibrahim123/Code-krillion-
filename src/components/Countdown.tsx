"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { fmtHms } from "./lib/format";
import { useNow } from "./lib/hooks";

/** "next dive 23:01:42". At zero it routes to the new dive, no reload. */
export function Countdown({ target, label = "next dive" }: { target: string; label?: string }) {
  const now = useNow(1000);
  const router = useRouter();
  const fired = useRef(false);
  const t = Date.parse(target);
  const left = now === null ? null : Math.max(0, t - now);

  useEffect(() => {
    if (left === 0 && !fired.current) {
      fired.current = true;
      router.push("/");
    }
  }, [left, router]);

  return (
    <div className="flex min-h-[4.25rem] flex-col items-center justify-center rounded-2xl border border-ink-dim/20 bg-[#0b0e22]/70 px-6 py-2">
      <span className="text-xs text-ink-dim">{label}</span>
      <span className="font-mono text-2xl text-ink tabular-nums" data-testid="next-dive">
        {left === null ? "--:--:--" : fmtHms(left)}
      </span>
    </div>
  );
}
