"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { fmtHms } from "./lib/format";
import { useNow } from "./lib/hooks";

/** Time to the next run. At zero it goes there. */
export function Countdown({ target }: { target: string }) {
  const now = useNow(1000);
  const router = useRouter();
  const fired = useRef(false);
  const left = now === null ? null : Math.max(0, Date.parse(target) - now);

  useEffect(() => {
    if (left === 0 && !fired.current) {
      fired.current = true;
      router.push("/");
    }
  }, [left, router]);

  return (
    <p>
      Next run in <span data-testid="next-dive">{left === null ? "--:--:--" : fmtHms(left)}</span>
    </p>
  );
}
