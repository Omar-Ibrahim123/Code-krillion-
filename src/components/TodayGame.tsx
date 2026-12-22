"use client";

import { useEffect, useState } from "react";
import { Header } from "./Header";
import { HOW_TO_PLAY_SEEN_KEY, HowToPlayModal } from "./HowToPlay";
import { readStorage, writeStorage } from "./lib/hooks";
import { PlayStage } from "./PlayStage";
import { Scene } from "./Scene";
import { useDiveGame } from "./useDiveGame";

const MODE = { kind: "today" } as const;

/** The Today screen: one run, six questions, twenty seconds each. */
export function TodayGame() {
  const { stage, number, depthM } = useDiveGame(MODE);
  const [help, setHelp] = useState(false);

  // First-timers get the rules when they press Start, not before they've seen the game.
  const begin = () => {
    if (stage.phase === "begin" && !readStorage("local", HOW_TO_PLAY_SEEN_KEY)) return setHelp(true);
    stage.onBegin();
  };
  useEffect(() => {
    if (stage.phase === "playing") writeStorage("local", HOW_TO_PLAY_SEEN_KEY, "1");
  }, [stage.phase]);

  const closeHelp = () => {
    setHelp(false);
    if (!readStorage("local", HOW_TO_PLAY_SEEN_KEY)) writeStorage("local", HOW_TO_PLAY_SEEN_KEY, "1");
  };

  const cont = stage.phase === "continue";
  const title = stage.phase === "begin" || stage.phase === "loading";
  return (
    <Scene depth={depthM} hideBug={title || cont}>
      <Header playing={!title && !cont} slot={stage.slot} depth={title ? undefined : depthM} onHelp={() => setHelp(true)} />
      <PlayStage
        {...stage}
        onBegin={begin}
        beginTitle={cont ? `Question ${stage.slot} of 6 is waiting` : "Six coding questions a day. The rarer your answer, the deeper you fall."}
        beginNote={cont ? "The clock starts when you press the button." : number ? `Run #${number}. Twenty seconds a question.` : undefined}
      />
      <HowToPlayModal open={help} onClose={closeHelp} />
    </Scene>
  );
}
