"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { sfx, useMuted } from "@/src/audio";
import { isEditableTarget } from "./lib/hooks";

/** M toggles sound outside text fields; Alt+M works everywhere (inputs included). */
function useSoundHotkey() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "KeyM" || e.ctrlKey || e.metaKey || e.repeat) return;
      if (!e.altKey && (e.shiftKey || isEditableTarget(e.target))) return;
      e.preventDefault();
      sfx.setMuted(!sfx.isMuted());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

function SoundButton() {
  const [muted, setMuted] = useMuted();
  return (
    <button
      type="button"
      className="btn btn-sm"
      data-testid="sound-toggle"
      aria-pressed={!muted}
      aria-label={muted ? "Sound is off" : "Sound is on"}
      title="Sound (M)"
      onClick={() => {
        sfx.unlock();
        setMuted(!muted);
      }}
    >
      <svg width="22" height="18" viewBox="0 0 11 9" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true">
        <path d="M0 3h2v3H0zM2 2h1v5H2zM3 1h1v7H3zM4 0h1v9H4z" />
        {muted ? <path d="M7 3h1v1H7zM9 3h1v1H9zM8 4h1v1H8zM7 5h1v1H7zM9 5h1v1H9z" /> : <path d="M6 3h1v3H6zM8 2h1v5H8zM10 1h1v7h-1z" />}
      </svg>
    </button>
  );
}

const NAV = [
  { href: "/", label: "Today" },
  { href: "/archive", label: "Archive" },
  { href: "/stats", label: "Stats" },
] as const;

/** Wordmark left, small keys right. On the title screen the big wordmark replaces
 * the small one; mid-run only the sound key is left, so nothing can be hit by accident. */
export function Header({ onHelp, bare = false, playing = false, tag }: { onHelp?: () => void; bare?: boolean; playing?: boolean; tag?: string }) {
  useSoundHotkey();
  const path = usePathname();
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-3 sm:p-5">
      <div className="flex items-center gap-3">
        {bare ? null : (
          <Link href="/" aria-label="Bare Metal, today's run" className="sky text-[26px] leading-none no-underline sm:text-[30px]">
            Bare Metal
          </Link>
        )}
        {tag ? <span className="bg-ink px-2 py-0.5 text-cream">{tag}</span> : null}
      </div>
      <nav aria-label="Main" className="ml-auto flex items-center gap-1 sm:gap-2">
        {(playing ? [] : NAV).filter((n) => n.href !== path).map((n) => (
          <Link key={n.href} href={n.href} className="btn btn-sm">
            {n.label}
          </Link>
        ))}
        {playing ? null : onHelp ? (
          <button type="button" onClick={onHelp} className="btn btn-sm" aria-label="How to play" title="How to play">
            ?
          </button>
        ) : path === "/how-to-play" ? null : (
          <Link href="/how-to-play" className="btn btn-sm" aria-label="How to play" title="How to play">
            ?
          </Link>
        )}
        <SoundButton />
      </nav>
    </header>
  );
}
