import { createElement, type ReactElement } from "react";
import type { Zone } from "@/src/config/game";
import { BracketOctopus } from "./BracketOctopus";
import { Bubbles } from "./Bubbles";
import type { CreatureProps } from "./CreatureSvg";
import { NullJelly } from "./NullJelly";
import { Oyster } from "./Oyster";
import { PointerSquid } from "./PointerSquid";
import { SemicolonShrimp } from "./SemicolonShrimp";
import { Tabfish } from "./Tabfish";

export type { CreatureProps } from "./CreatureSvg";
export { Tabfish, SemicolonShrimp, PointerSquid, BracketOctopus, NullJelly, Oyster, Bubbles };
export { ReefFish, GlowFish, Lanternfish } from "./fish";

export type TierKey = "common" | "uncommon" | "rare" | "deep" | "unique" | "pearl" | "surfaced";

type CreatureComponent = (props: CreatureProps) => ReactElement;

export const ZONE_CREATURE: Record<Zone, CreatureComponent> = {
  shallows: Tabfish,
  twilight: SemicolonShrimp,
  midnight: PointerSquid,
  abyssal: BracketOctopus,
  hadal: NullJelly,
};

export const TIER_CREATURE: Record<TierKey, CreatureComponent> = {
  common: Tabfish,
  uncommon: SemicolonShrimp,
  rare: PointerSquid,
  deep: BracketOctopus,
  unique: NullJelly,
  pearl: Oyster,
  surfaced: Bubbles,
};

/** The companion creature for a depth zone. */
export function ZoneCreature({ zone, size, className, title }: { zone: Zone } & CreatureProps) {
  return createElement(ZONE_CREATURE[zone], { size, className, title });
}

/** The small results-row icon for an answer tier. */
export function TierCreature({ tier, size, className, title }: { tier: TierKey } & CreatureProps) {
  return createElement(TIER_CREATURE[tier], { size: size ?? 28, className, title });
}
