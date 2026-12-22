import { TIER_EMOJI, ZONES, type Tier } from "@/src/config/game";
import { zoneForDepth } from "@/src/engine/rarity";

export interface ShareSlot {
  status: "valid" | "surfaced" | "missing";
  tier?: Tier | "surfaced";
  isPearl?: boolean;
}

/** Share text: run number, depth, zone and one emoji per prompt. Never answers. */
export function shareText(number: number, depthM: number, slots: ShareSlot[], siteUrl: string): string {
  const zone = ZONES.find((z) => z.zone === zoneForDepth(depthM))!;
  const emojis = slots
    .map((s) => {
      if (s.status !== "valid") return TIER_EMOJI.surfaced;
      if (s.isPearl) return TIER_EMOJI.pearl;
      return TIER_EMOJI[(s.tier as Tier) ?? "common"];
    })
    .join(" ");
  const lines = [`Bare Metal #${number} · ${depthM.toLocaleString("en-US")} layers down · ${zone.name}`, emojis];
  if (siteUrl) lines.push(siteUrl);
  return lines.join("\n");
}
