import { MAX_DEPTH_M, ZONES } from "@/src/config/game";

/** World units are virtual pixels. The canvas is drawn small and scaled up by whole numbers. */
export const PX_PER_LAYER = 0.3;
/** Room above the computer's lid (y < 0) and solid metal under the last layer. */
export const SKY = 260;
export const FLOOR = 240;
export const DEPTH_PX = MAX_DEPTH_M * PX_PER_LAYER;
export const WORLD_H = SKY + DEPTH_PX + FLOOR;
/** Where the bug sits before the run starts: on top of the monitor. */
export const PERCH_Y = -97;
/** Just inside the lid. Depth 0 maps here. */
export const ENTRY_Y = 44;

export const zoneTop = (i: number) => (i < ZONES.length ? ZONES[i].minM * PX_PER_LAYER : DEPTH_PX);
export const bugY = (depth: number) => ENTRY_Y + depth * PX_PER_LAYER * ((DEPTH_PX - ENTRY_Y - 8) / DEPTH_PX);

export type View = { w: number; h: number; scale: number };

/** About 225 virtual pixels tall on a laptop, never less than 130 wide on a phone. */
export function viewFor(cssW: number, cssH: number): View {
  const scale = Math.max(2, Math.round(Math.min(cssH / 225, cssW / 128)));
  return { w: Math.ceil(cssW / scale), h: Math.ceil(cssH / scale), scale };
}
