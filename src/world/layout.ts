import { MAX_DEPTH_M, ZONES } from "@/src/config/game";

/** World units are virtual pixels. The canvas is drawn small and scaled up by whole numbers. */
export const PX_PER_BYTE = 0.6;
/** Where the bug starts, below the top edge of the desktop. */
export const ENTRY_Y = 130;
/** Black screen under the last byte. */
export const FLOOR = 340;
export const bugY = (depth: number) => ENTRY_Y + depth * PX_PER_BYTE;
export const BOTTOM_Y = bugY(MAX_DEPTH_M) + 20;
export const WORLD_H = BOTTOM_Y + FLOOR;

/** Zones change exactly where the bug is when the depth crosses the cutoff. */
export const zoneTop = (i: number) => (i <= 0 ? 0 : i < ZONES.length ? bugY(ZONES[i].minM) : BOTTOM_Y);

export type View = { w: number; h: number; scale: number };

/** 450 virtual pixels tall on a laptop: about what a screen had when windows looked like this. */
export function viewFor(cssW: number, cssH: number): View {
  const scale = Math.max(2, Math.round(cssH / 450));
  return { w: Math.ceil(cssW / scale), h: Math.ceil(cssH / scale), scale };
}
