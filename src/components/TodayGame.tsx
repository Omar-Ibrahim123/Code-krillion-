"use client";

import { useEffect, useState } from "react";
import { PlayHeader } from "./Header";
import { HOW_TO_PLAY_SEEN_KEY, HowToPlayModal } from "./HowToPlay";
import { readStorage, writeStorage } from "./lib/hooks";
import { PlayStage } from "./PlayStage";
import { Scene } from "./Scene";
import { useDiveGame } from "./useDiveGame";

const MODE = { kind: "today" } as const;

/** The Today screen: one dive, six prompts, twenty seconds each. */
export function TodayGame() {
  const { stage, number, today, depthM, scatterKey } = useDiveGame(MODE);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first-visit flag lives in localStorage
    if (!readStorage("local", HOW_TO_PLAY_SEEN_KEY)) setHelp(true);
  }, []);

  const closeHelp = () => {
    setHelp(false);
    writeStorage("local", HOW_TO_PLAY_SEEN_KEY, "1");
  };

  const cont = stage.phase === "continue";
  return (
    <Scene depthM={depthM} scatterKey={scatterKey}>
      <PlayHeader onHelp={() => setHelp(true)} />
      <PlayStage
        {...stage}
        beginTitle={cont ? `Prompt ${stage.slot} is waiting.` : number ? `Dive #${number}` : "Today's dive"}
        beginNote={
          cont
            ? "You came up for air. The clock starts again when you press."
            : today
              ? "Six prompts. Rarer answers sink you deeper. Nobody sees what you typed until you finish."
              : undefined
        }
      />
      <HowToPlayModal open={help} onClose={closeHelp} />
    </Scene>
  );
}
