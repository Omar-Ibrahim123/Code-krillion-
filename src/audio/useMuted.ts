"use client";

import { useCallback, useSyncExternalStore } from "react";
import { sfx } from "./sfx";

const getServerSnapshot = () => false;

/** [muted, setMuted], synced with sfx and persisted in localStorage ("baremetal:muted"). */
export function useMuted(): [boolean, (m: boolean) => void] {
  const muted = useSyncExternalStore(sfx.subscribe, sfx.isMuted, getServerSnapshot);
  const setMuted = useCallback((m: boolean) => sfx.setMuted(m), []);
  return [muted, setMuted];
}
