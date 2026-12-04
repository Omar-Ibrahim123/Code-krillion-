"use client";

import { FishSchool, OceanBackground } from "@/src/theme";
import { zoneForDepth } from "@/src/engine/rarity";

/** Ocean + fish behind every screen. Depth drives the light and the species. */
export function Scene({ depthM, scatterKey, children }: { depthM: number; scatterKey?: number; children: React.ReactNode }) {
  return (
    <>
      <OceanBackground depthM={depthM} />
      <FishSchool zone={zoneForDepth(depthM)} scatterKey={scatterKey} />
      <div className="relative z-10 flex min-h-dvh flex-col">{children}</div>
    </>
  );
}
