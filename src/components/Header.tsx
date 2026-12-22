"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { sfx, useMuted } from "@/src/audio";
import { PROMPTS_PER_DAY, ZONES } from "@/src/config/game";
import { zoneForDepth } from "@/src/engine/rarity";
import { Sprite } from "@/src/world/Sprite";
import { fmtNum, ZONE_COLOR, zoneInfo } from "./lib/format";
import { isEditableTarget, useNow } from "./lib/hooks";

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
      className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center"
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

/** Counts towards `value` in visible jumps while the bug falls. */
function useCount(value: number, ms = 1500): number {
  const [n, setN] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const a = from.current;
    if (a === value) return;
    const t0 = Date.now();
    const id = window.setInterval(() => {
      const k = Math.min(1, (Date.now() - t0) / ms);
      const v = Math.round(a + (value - a) * (1 - (1 - k) * (1 - k)));
      from.current = v;
      setN(v);
      if (k >= 1) window.clearInterval(id);
    }, 60);
    return () => window.clearInterval(id);
  }, [value, ms]);
  return n;
}

/** Depth so far: a light per layer, the number, and the layer's name. */
function DepthMeter({ depth, compact }: { depth: number; compact: boolean }) {
  const n = useCount(depth);
  const at = ZONES.findIndex((z) => z.zone === zoneForDepth(n));
  return (
    <div data-testid="depth-meter" role="group" aria-label={`${fmtNum(depth)} bytes deep, ${zoneInfo(zoneForDepth(depth)).where}`} className={"items-center gap-2 sm:flex sm:gap-3 " + (compact ? "hidden" : "flex")}>
      <span className="hidden gap-1 sm:flex" aria-hidden="true">
        {ZONES.map((z, i) => (
          <span key={z.zone} className="h-5 w-3.5 border-2 border-ink" style={{ background: i <= at ? ZONE_COLOR[z.zone] : "#86818f" }} />
        ))}
      </span>
      <span className="min-w-[5ch] text-right">{fmtNum(n)}</span>
      <span className="hidden min-w-[8ch] sm:inline">{ZONES[at].name}</span>
    </div>
  );
}

function Clock() {
  const now = useNow(5000);
  return (
    <span className="hidden min-w-[5ch] sm:inline" aria-hidden="true">
      {now === null ? "" : new Date(now).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
    </span>
  );
}

const NAV = [
  { href: "/", label: "Today" },
  { href: "/archive", label: "Archive" },
  { href: "/stats", label: "Stats" },
] as const;

type Props = {
  onHelp?: () => void;
  /** Mid-run there is nothing to press by accident: the menu gives way to the six questions. */
  playing?: boolean;
  slot?: number;
  depth?: number;
  tag?: string;
};

/** The taskbar: always at the bottom, whatever the rest of the screen has turned into. */
export function Header({ onHelp, playing = false, slot, depth, tag }: Props) {
  useSoundHotkey();
  const path = usePathname();
  return (
    <header data-skin="desktop" className="fixed inset-x-0 bottom-0 z-30 flex h-12 items-center gap-1 border-t-2 border-ink bg-[#c9c5cf] px-1.5 text-ink shadow-[inset_0_2px_0_0_#f4f2f6] sm:gap-2 sm:px-2">
      <Link href="/" aria-label="Core Dump, today's run" className="btn btn-sm shrink-0 px-2">
        <Sprite name="moth1" scale={2} className="h-[22px] w-auto sm:h-[30px]" />
        <span className="hidden md:inline">Core Dump</span>
      </Link>
      {tag ? <span className="hidden px-2 sm:inline">{tag}</span> : null}
      {playing && slot ? (
        <ol className="flex list-none gap-1 p-0" aria-label={`Question ${Math.min(slot, PROMPTS_PER_DAY)} of ${PROMPTS_PER_DAY}`}>
          {Array.from({ length: PROMPTS_PER_DAY }, (_, i) => (
            <li key={i} aria-hidden="true" className="bevel flex h-8 w-7 items-center justify-center sm:h-9 sm:w-11" style={i + 1 === slot ? { background: "#f4f2f6" } : undefined}>
              {i + 1 < slot ? <span className="h-3 w-3 border-2 border-ink bg-[#2b45d4]" /> : <span className={i + 1 === slot ? "" : "text-[#86818f]"}>{i + 1}</span>}
            </li>
          ))}
        </ol>
      ) : null}
      {playing ? null : (
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="btn btn-sm px-2 sm:px-3.5" data-down={n.href === path || undefined} aria-current={n.href === path ? "page" : undefined}>
              {n.label}
            </Link>
          ))}
          {onHelp ? (
            <button type="button" onClick={onHelp} className="btn btn-sm px-2 sm:px-3.5" aria-label="How to play" title="How to play">
              ?
            </button>
          ) : (
            <Link href="/how-to-play" className="btn btn-sm px-2 sm:px-3.5" data-down={path === "/how-to-play" || undefined} aria-label="How to play" title="How to play">
              ?
            </Link>
          )}
        </nav>
      )}
      <div className="inset ml-auto flex h-9 items-center gap-2 bg-[#c9c5cf]! px-1.5 sm:px-3">
        {depth === undefined ? <Clock /> : <DepthMeter depth={depth} compact={!playing} />}
        <SoundButton />
      </div>
    </header>
  );
}
