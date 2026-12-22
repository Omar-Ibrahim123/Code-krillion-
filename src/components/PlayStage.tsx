"use client";

import { useEffect, useRef } from "react";
import { ANSWER_TIME_MS, PROMPTS_PER_DAY, TIER_LABEL, type Zone } from "@/src/config/game";
import { zoneForDepth } from "@/src/engine/rarity";
import { Sprite } from "@/src/world/Sprite";
import { AnswerInput } from "./AnswerInput";
import { DepthMeter } from "./DepthMeter";
import { fmtNum, zoneInfo } from "./lib/format";
import { Logo } from "./Logo";
import { Timer } from "./Timer";

export type StagePhase = "loading" | "begin" | "continue" | "starting" | "playing" | "between" | "done" | "error";

export type TierName = keyof typeof TIER_LABEL;
export type Flash = { key: number; addedM: number; kind: "valid" | "pearl" | "surfaced" | "timeout"; tier: TierName; corrected?: string };

export type StageMessage = { kind: "invalid" | "error" | "info"; text: string } | null;

export type StageProps = {
  phase: StagePhase;
  slot: number;
  depthM: number;
  promptText: string;
  /** Line under the wordmark, e.g. "Run #2". */
  beginTitle: string;
  beginNote?: string;
  onBegin: () => void;
  input: string;
  setInput: (v: string) => void;
  onDive: () => void;
  onSurface: () => void;
  suggestion: string | null;
  acceptSuggestion: () => boolean;
  options: { id: string; display: string }[] | null;
  onChoose: (id: string) => void;
  message: StageMessage;
  cooldownLeftMs: number;
  busy: boolean;
  shakeKey: number;
  flash: Flash | null;
  zoneBanner: { key: number; zone: Zone } | null;
  deadline: number | null;
  onWarnSecond: (s: number) => void;
  onExpire: () => void;
  errorAction?: { label: string; onClick: () => void };
};

/** The play screen shared by Today and practice: one question at a time, nothing about past answers. */
export function PlayStage(p: StageProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const beginRef = useRef<HTMLButtonElement>(null);
  const playing = p.phase === "playing";

  useEffect(() => {
    if (playing) inputRef.current?.focus({ preventScroll: true });
    if (p.phase === "begin" || p.phase === "continue") beginRef.current?.focus({ preventScroll: true });
  }, [playing, p.phase, p.slot]);

  if (p.phase === "loading") return <main className="flex-1" aria-busy="true" />;

  if (p.phase === "begin" || p.phase === "continue") {
    return (
      <main className="flex flex-1 flex-col items-center justify-between px-4 pb-[max(20px,3vh)] text-center">
        <h1 className="mt-2 sm:-mt-[2vh]">
          <span className="sr-only">Bare Metal</span>
          <Logo className="h-auto max-h-[31vh] w-[min(560px,80vw)]" />
        </h1>
        <div className="flex flex-col items-center gap-3">
          <button ref={beginRef} type="button" data-testid="begin-button" onClick={p.onBegin} className="btn btn-go px-10 py-4 text-[30px]">
            {p.phase === "begin" ? "Start" : "Carry on"}
          </button>
          <div className="bg-ink px-4 py-2 text-cream">
            <p>{p.beginTitle}</p>
            {p.beginNote ? <p>{p.beginNote}</p> : null}
          </div>
        </div>
      </main>
    );
  }

  if (p.phase === "error") {
    return (
      <main className="flex flex-1 items-center justify-center p-4">
        <div className="plate max-w-md p-8 text-center" role="alert">
          <h1 className="text-3xl">{p.message?.text ?? "Something broke."}</h1>
          {p.errorAction ? (
            <button type="button" onClick={p.errorAction.onClick} className="btn mt-6">
              {p.errorAction.label}
            </button>
          ) : null}
        </div>
      </main>
    );
  }

  const zone = zoneInfo(p.zoneBanner?.zone ?? zoneForDepth(p.depthM));
  const cooling = p.cooldownLeftMs > 0;
  return (
    // clipped so the question sliding in from below never makes the page scroll
    <main className="relative flex flex-1 flex-col items-center overflow-y-clip px-3 pb-3 sm:px-6">
      <DepthMeter depth={p.depthM} />

      {/* the score, called out while the bug falls */}
      <div className="pointer-events-none absolute inset-x-0 top-[38vh] flex justify-center px-4" aria-live="polite">
        {p.flash ? (
          <div key={p.flash.key} data-testid="depth-flash" className="pop flex flex-col items-center gap-3 text-center">
            {p.flash.kind === "timeout" || p.flash.kind === "surfaced" ? (
              <p className="sky text-[clamp(2.5rem,6vw,4.5rem)] leading-none">{p.flash.kind === "timeout" ? "Time's up" : "Skipped"}</p>
            ) : (
              <>
                <p className="sky text-[clamp(4rem,10vw,8rem)] leading-none [--o:4px] sm:[--o:5px]">
                  {fmtNum(p.flash.addedM)}
                  <span className="block text-[0.3em]">layers down</span>
                </p>
                <p className="plate flex items-center gap-3 px-4 py-2 font-display text-[26px] leading-none">
                  <Sprite name={p.flash.tier} scale={3} />
                  {TIER_LABEL[p.flash.tier]}
                </p>
                {p.flash.corrected ? (
                  <p className="bg-ink px-3 py-1 text-cream" data-testid="corrected-chip">
                    Read as {p.flash.corrected}
                  </p>
                ) : null}
              </>
            )}
            {p.zoneBanner ? (
              <p className="sky text-[30px]" data-testid="zone-banner">
                Now in {zone.name}
              </p>
            ) : null}
          </div>
        ) : null}
        {p.phase === "done" && !p.flash ? <p className="sky text-4xl">That&apos;s all six.</p> : null}
      </div>

      {/* the question */}
      <section
        aria-label={`Question ${Math.min(p.slot, PROMPTS_PER_DAY)} of ${PROMPTS_PER_DAY}`}
        className={"mt-[38vh] w-full max-w-[760px] " + (playing && p.promptText ? "rise" : "invisible")}
        data-testid="question"
      >
        <div className="plate p-4 sm:p-7">
          <p className="flex gap-2" aria-hidden="true">
            {Array.from({ length: PROMPTS_PER_DAY }, (_, i) => (
              <span key={i} className={"h-3 w-3 " + (i + 1 < p.slot ? "bg-ink" : i + 1 === p.slot ? "bg-red" : "bg-plate-lo")} />
            ))}
          </p>
          <h1 id="prompt-text" data-testid="prompt-text" className="mt-4 mb-5 min-h-[1.05em] text-[clamp(2.3rem,5vw,3.75rem)] text-balance">
            {p.promptText}
          </h1>
          <div className="flex items-stretch gap-2">
            <AnswerInput
              ref={inputRef}
              label={`Answer: ${p.promptText}`}
              value={p.input}
              onChange={p.setInput}
              onDive={p.onDive}
              onSurface={p.onSurface}
              onAccept={p.acceptSuggestion}
              disabled={!playing || cooling}
              shakeKey={p.shakeKey}
              invalid={p.message?.kind === "invalid"}
              describedBy="dive-status"
            />
            <button type="button" className="btn btn-go my-0 mr-1 px-4 sm:px-6" onClick={p.onDive} disabled={!playing || p.busy || cooling}>
              Drop
            </button>
          </div>
          <div className="mt-3">
            <Timer key={p.slot} deadline={playing ? p.deadline : null} totalMs={ANSWER_TIME_MS} onWarnSecond={p.onWarnSecond} onExpire={p.onExpire} />
          </div>
          <div className="mt-3 flex min-h-[2.6rem] items-center justify-between gap-4">
            <div id="dive-status" aria-live="polite" className="min-w-0">
              {cooling ? (
                <p className="text-red" data-testid="cooldown">
                  Too many misses. Wait {Math.ceil(p.cooldownLeftMs / 1000)}s.
                </p>
              ) : p.options?.length ? (
                <div className="flex flex-wrap items-center gap-1" data-testid="choices">
                  <span className="mr-1">{p.options.length === 1 ? "Did you mean" : "Which one?"}</span>
                  {p.options.map((o) => (
                    <button key={o.id} type="button" disabled={p.busy} onClick={() => p.onChoose(o.id)} className="btn btn-sm">
                      {o.display}
                    </button>
                  ))}
                  {p.options.length === 1 ? <kbd className="hidden sm:inline-block">Enter</kbd> : null}
                </div>
              ) : p.message ? (
                <p data-testid="dive-message" className={p.message.kind === "info" ? "" : "text-red"} role={p.message.kind === "invalid" ? "alert" : undefined}>
                  {p.message.text}
                </p>
              ) : p.suggestion ? (
                <p data-testid="suggestion">
                  Did you mean{" "}
                  <button
                    type="button"
                    className="txt"
                    onClick={() => {
                      p.acceptSuggestion();
                      inputRef.current?.focus();
                    }}
                  >
                    {p.suggestion}
                  </button>
                  ? <kbd className="hidden sm:inline-block">Tab</kbd>
                </p>
              ) : null}
            </div>
            <button type="button" data-testid="surface-link" onClick={p.onSurface} disabled={!playing || p.busy} className="txt shrink-0 text-ink-2">
              Skip
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
