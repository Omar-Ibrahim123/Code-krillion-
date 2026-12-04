import { ZONES, type Zone } from "@/src/config/game";
import { ZoneCreature } from "./creatures";

/** Small pill with the zone's companion creature and its name. */
export function ZoneBadge({ zone, className }: { zone: Zone; className?: string }) {
  const info = ZONES.find((z) => z.zone === zone) ?? ZONES[0];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-cyan/25 bg-deep/70 py-0.5 pr-3 pl-1.5 font-display text-xs font-medium text-ink ${className ?? ""}`}
      data-zone={zone}
    >
      <ZoneCreature zone={zone} size={18} />
      <span>{info.name}</span>
    </span>
  );
}
