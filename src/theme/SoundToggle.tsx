"use client";

import { useEffect } from "react";
import { useMuted } from "./audio/useMuted";

/**
 * Header speaker button. aria-pressed is true while sound is on.
 * Pass `hotkey` to also toggle on the M key (ignored while typing in a field).
 */
export function SoundToggle({ className, hotkey = false }: { className?: string; hotkey?: boolean }) {
  const [muted, setMuted] = useMuted();

  useEffect(() => {
    if (!hotkey) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== "m" && ev.key !== "M") return;
      if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat) return;
      const t = ev.target as HTMLElement | null;
      if (t && (t.isContentEditable || t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT")) return;
      ev.preventDefault();
      setMuted(!muted);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hotkey, muted, setMuted]);

  return (
    <button
      type="button"
      className={`inline-flex h-9 w-9 items-center justify-center rounded-md text-ink-dim transition-colors hover:text-ink ${className ?? ""}`}
      aria-pressed={!muted}
      aria-label="Sound"
      title="Sound (M)"
      onClick={() => setMuted(!muted)}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" fillOpacity="0.15" />
        {muted ? (
          <path d="M16 9.5l5 5M21 9.5l-5 5" />
        ) : (
          <>
            <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
            <path d="M18.3 6.6a7.6 7.6 0 0 1 0 10.8" />
          </>
        )}
      </svg>
    </button>
  );
}
