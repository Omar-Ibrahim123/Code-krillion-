"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { SoundToggle, Wordmark } from "@/src/theme";
import { sfx } from "@/src/theme/audio/sfx";
import { isEditableTarget } from "./lib/hooks";

/** M toggles sound outside text fields; Alt+M works everywhere (inputs included). */
function useSoundHotkey() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "KeyM" || e.ctrlKey || e.metaKey || e.repeat) return;
      const anywhere = e.altKey;
      if (!anywhere && (e.shiftKey || isEditableTarget(e.target))) return;
      e.preventDefault();
      sfx.setMuted(!sfx.isMuted());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

const linkCls =
  "rounded-md px-2 py-1 text-ink-dim transition-colors hover:text-ink focus-visible:text-ink aria-[current=page]:text-ink";

/** Minimal header for the play screens: wordmark left, help / stats / sound right. */
export function PlayHeader({ onHelp, extra }: { onHelp?: () => void; extra?: React.ReactNode }) {
  useSoundHotkey();
  return (
    <header className="relative z-20 flex items-center justify-between px-4 pt-5 sm:px-8 lg:px-11 lg:pt-8">
      <div className="flex items-baseline gap-4">
        <Link href="/" aria-label="Trench, today's dive" className="rounded-md">
          <Wordmark className="text-[26px] leading-none" />
        </Link>
        {extra}
      </div>
      <nav aria-label="Main" className="flex items-center gap-3 text-[15px] sm:gap-5">
        {onHelp ? (
          <button type="button" onClick={onHelp} className={`${linkCls} text-lg`} aria-label="How to play" title="How to play">
            ?
          </button>
        ) : (
          <Link href="/how-to-play" className={`${linkCls} text-lg`} aria-label="How to play" title="How to play">
            ?
          </Link>
        )}
        <Link href="/stats" className={linkCls}>
          Stats
        </Link>
        <SoundToggle />
      </nav>
    </header>
  );
}

const NAV = [
  { href: "/", label: "Today" },
  { href: "/archive", label: "Archive" },
  { href: "/stats", label: "Stats" },
  { href: "/how-to-play", label: "How to play" },
] as const;

/** Full header for results, stats, archive and how-to-play. */
export function NavHeader({ sub }: { sub?: React.ReactNode }) {
  useSoundHotkey();
  const path = usePathname();
  return (
    <header className="relative z-20 mx-auto flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 pt-5 sm:px-8 lg:px-12 lg:pt-8">
      <div className="flex min-w-0 items-baseline gap-4">
        <Link href="/" aria-label="Trench, today's dive" className="rounded-md">
          <Wordmark className="text-[32px] leading-none" />
        </Link>
        {sub ? <span className="truncate font-mono text-sm text-ink-dim">{sub}</span> : null}
      </div>
      <nav aria-label="Main" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] sm:gap-x-6 sm:text-base">
        {NAV.map((n) => {
          const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
          return (
            <Link key={n.href} href={n.href} className={linkCls} aria-current={active ? "page" : undefined}>
              {n.label}
            </Link>
          );
        })}
        <SoundToggle />
      </nav>
    </header>
  );
}
