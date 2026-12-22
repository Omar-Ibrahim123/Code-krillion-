"use client";

import { useEffect, useRef } from "react";
import { ANSWER_TIME_MS, PROMPTS_PER_DAY, TIER_LABEL, type Zone } from "@/src/config/game";
import { zoneForDepth } from "@/src/engine/rarity";
import { Sprite } from "@/src/world/Sprite";
import { AnswerInput } from "./AnswerInput";
import { fmtNum, zoneInfo } from "./lib/format";
import { Logo } from "./Logo";
import { Panel } from "./Panel";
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
  /** What the readme on the title screen says. */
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

/** What the question calls itself in each layer. */
const TITLE: Record<Zone, (n: number) => string> = {
  desktop: (n) => `question_${n}.exe`,
  editor: (n) => `question_${n}.py`,
  terminal: () => "question",
  memory: (n) => `0x7FFC${n}0`,
  raw: () => "qu#st%on",
};

/** The line inside the pop-up for each kind of answer. */
const TIER_NOTE: Record<TierName, string> = {
  common: "Everyone says that.",
  uncommon: "It was on the slides.",
  rare: "Somebody did the reading.",
  deep: "Where did you find that?",
  unique: "Nobody else said it.",
  pearl: "You found the hidden one.",
  surfaced: "",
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
      <main className="relative flex-1 px-3">
        <div className="relative mx-auto mt-[76px] w-full max-w-[524px] lg:absolute lg:left-[calc(50%-328px)] lg:mt-0 lg:top-[min(76px,calc(9*var(--vh)))]">
          {/* sitting on the title bar until you press Start */}
          <Sprite name="moth1" scale={4} className="absolute right-[88px] bottom-full z-10 -mb-1.5" />
          <Panel title="coredump.exe" body="" className="open-win">
            <h1 className="bg-ink px-6 pt-5 pb-3">
              <span className="sr-only">Core Dump</span>
              <Logo className="mx-auto h-auto max-h-[calc(29*var(--vh))] w-full max-w-[372px]" />
            </h1>
            <div className="flex gap-4 p-5">
              <button ref={beginRef} type="button" data-testid="begin-button" onClick={p.onBegin} className="btn btn-go dotted min-h-[64px] flex-[2]">
                <span className="px-6 sm:px-10">{p.phase === "begin" ? "Start" : "Resume"}</span>
              </button>
              <span aria-hidden="true" className="btn min-h-[64px] flex-1 cursor-default! px-3 text-[#86818f] [text-shadow:2px_2px_0_#f4f2f6]">
                Cancel
              </span>
            </div>
          </Panel>
        </div>
        <Panel title="readme.txt" body="inset p-4" className="open-win mx-auto mt-8 w-full max-w-[600px] lg:absolute lg:top-[min(620px,calc(100*var(--vh)-290px))] lg:left-[calc(50%-30px)] lg:mt-0 lg:[@media(max-height:820px)]:top-[calc(100*var(--vh)-330px)] lg:[@media(max-height:820px)]:left-[calc(50%+212px)] lg:[@media(max-height:820px)]:w-[min(400px,calc(50%-224px))]">
          <p>
            {p.beginTitle}
            {p.beginNote ? <span className="mt-3 block">{p.beginNote}</span> : null}
          </p>
        </Panel>
      </main>
    );
  }

  if (p.phase === "error") {
    return (
      <main className="flex flex-1 items-center justify-center p-4">
        <div role="alert" className="w-full max-w-[520px]">
          <Panel title="Error" className="open-win">
            <div className="flex items-start gap-6">
              <Sprite name="mine" scale={4} className="shrink-0" />
              <h1>{p.message?.text ?? "Something broke."}</h1>
            </div>
            {p.errorAction ? (
              <button type="button" onClick={p.errorAction.onClick} className="btn btn-go mt-6">
                {p.errorAction.label}
              </button>
            ) : null}
          </Panel>
        </div>
      </main>
    );
  }

  const zone = zoneInfo(p.zoneBanner?.zone ?? zoneForDepth(p.depthM));
  const cooling = p.cooldownLeftMs > 0;
  const n = Math.min(p.slot, PROMPTS_PER_DAY);
  return (
    <main className="relative flex flex-1 flex-col items-center px-3 sm:px-6">
      {/* the score, called out while the bug falls */}
      <div className="pointer-events-none absolute inset-x-0 top-[calc(44*var(--vh))] flex justify-center px-4" aria-live="polite">
        {p.flash ? (
          <div key={p.flash.key} data-testid="depth-flash" className="pop flex flex-col items-center gap-5 text-center">
            {p.flash.kind === "timeout" || p.flash.kind === "surfaced" ? (
              <p className="sky mid">{p.flash.kind === "timeout" ? "Time's up" : "Skipped"}</p>
            ) : (
              <>
                <p className="flex flex-col items-center gap-4">
                  <span className={"sky big" + (zone.zone === "raw" ? " solid" : "")}>+{fmtNum(p.flash.addedM)}</span> <span className="strip">bytes deeper</span>
                </p>
                <Panel title={TIER_LABEL[p.flash.tier]} body="flex items-center gap-4 px-5 py-3 text-left" className="min-w-[300px]">
                  <Sprite name={p.flash.tier} scale={4} className="shrink-0" />
                  <span>{p.flash.corrected ? <span data-testid="corrected-chip">Read as {p.flash.corrected}</span> : TIER_NOTE[p.flash.tier]}</span>
                </Panel>
              </>
            )}
            {p.zoneBanner ? (
              <p className="strip" data-testid="zone-banner">
                Now {zone.where}
              </p>
            ) : null}
          </div>
        ) : null}
        {p.phase === "done" && !p.flash ? <p className="sky mid">That&apos;s all six.</p> : null}
      </div>

      {/* the question, dressed as whatever layer you're in */}
      <section
        key={p.slot}
        aria-label={`Question ${n} of ${PROMPTS_PER_DAY}`}
        className={"mt-[calc(41*var(--vh))] w-full max-w-[900px] " + (playing && p.promptText ? "open-win" : "invisible")}
        data-testid="question"
      >
        <Panel skin={zone.zone} title={TITLE[zone.zone](n)} right={zone.zone === "desktop" ? undefined : `${n} of ${PROMPTS_PER_DAY}`} body="p-4 sm:px-8 sm:pt-6 sm:pb-5">
          <h1 id="prompt-text" data-testid="prompt-text" className={"mb-5 min-h-[1.2em] text-balance " + (p.promptText.length > 60 ? "text-[1.5em] leading-[1.2]" : "t2")}>
            {p.promptText}
          </h1>
          <div className="flex items-stretch gap-3">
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
            <button type="button" className="btn btn-go px-4 sm:px-7" onClick={p.onDive} disabled={!playing || p.busy || cooling}>
              Run
            </button>
          </div>
          <div className="mt-5">
            <Timer key={p.slot} deadline={playing ? p.deadline : null} totalMs={ANSWER_TIME_MS} onWarnSecond={p.onWarnSecond} onExpire={p.onExpire} />
          </div>
          <div className="mt-3 flex min-h-10 items-center justify-between gap-4">
            <div id="dive-status" aria-live="polite" className="min-w-0">
              {cooling ? (
                <p className="text-bad" data-testid="cooldown">
                  Too many misses. Wait {Math.ceil(p.cooldownLeftMs / 1000)}s.
                </p>
              ) : p.options?.length ? (
                <div className="flex flex-wrap items-center gap-2" data-testid="choices">
                  <span>{p.options.length === 1 ? "Did you mean" : "Which one?"}</span>
                  {p.options.map((o) => (
                    <button key={o.id} type="button" disabled={p.busy} onClick={() => p.onChoose(o.id)} className="btn btn-sm">
                      {o.display}
                    </button>
                  ))}
                  {p.options.length === 1 ? <kbd className="hidden sm:inline-block">Enter</kbd> : null}
                </div>
              ) : p.message ? (
                <p data-testid="dive-message" className={p.message.kind === "info" ? "" : "text-bad"} role={p.message.kind === "invalid" ? "alert" : undefined}>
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
            <button type="button" data-testid="surface-link" onClick={p.onSurface} disabled={!playing || p.busy} className="txt shrink-0 text-dim">
              Skip
            </button>
          </div>
        </Panel>
      </section>
    </main>
  );
}
