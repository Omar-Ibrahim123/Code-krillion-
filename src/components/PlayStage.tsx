"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import { ANSWER_TIME_MS, PROMPTS_PER_DAY, type Zone } from "@/src/config/game";
import { ZoneCreature } from "@/src/theme";
import { DepthGauge } from "./DepthGauge";
import { DiveInput } from "./DiveInput";
import { KeyHints } from "./KeyHints";
import { fmtClock, fmtNum, zoneInfo } from "./lib/format";
import { ProgressDots } from "./ProgressDots";
import { Timer } from "./Timer";

export type StagePhase = "loading" | "begin" | "continue" | "starting" | "playing" | "between" | "done" | "error";

export type Flash = { key: number; addedM: number; kind: "valid" | "pearl" | "surfaced" | "timeout"; corrected?: string };

export type StageMessage = { kind: "invalid" | "error" | "info"; text: string } | null;

export type StageProps = {
  phase: StagePhase;
  slot: number;
  depthM: number;
  promptText: string;
  /** Heading for the begin / continue card, e.g. "Dive #2". */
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
  footer?: React.ReactNode;
  errorAction?: { label: string; onClick: () => void };
};

/** The minimal centred play screen shared by Today and practice dives. Never lists past answers. */
export function PlayStage(p: StageProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const beginRef = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();
  const playing = p.phase === "playing";
  const inputDisabled = !playing || p.cooldownLeftMs > 0;

  useEffect(() => {
    if (playing && p.cooldownLeftMs <= 0) inputRef.current?.focus();
    if (p.phase === "begin" || p.phase === "continue") beginRef.current?.focus();
  }, [playing, p.phase, p.cooldownLeftMs, p.slot]);

  const showPrompt = p.phase === "playing" || p.phase === "between" || p.phase === "starting";
  const fade = reduced ? { duration: 0 } : { duration: 0.35 };

  return (
    <>
      <DepthGauge depthM={p.depthM} />
      <main className="flex flex-1 flex-col items-center">
        <div className="flex w-full max-w-[920px] flex-1 flex-col items-center justify-center px-4 pt-6 pb-10 sm:px-8 lg:pt-0">
          {/* depth flash: fixed-height slot so nothing jumps */}
          <div className="flex h-16 items-end justify-center" aria-live="polite">
            <AnimatePresence>
              {p.flash ? (
                <motion.p
                  key={p.flash.key}
                  data-testid="depth-flash"
                  initial={reduced ? { opacity: 1 } : { opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.6 } }}
                  transition={fade}
                  className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1"
                >
                  <span
                    className={
                      "font-mono text-4xl font-medium tracking-tight drop-shadow-[0_0_14px_currentColor] " +
                      (p.flash.kind === "pearl" ? "text-gold" : p.flash.kind === "valid" ? "text-cyan" : "text-ink-dim")
                    }
                  >
                    +{fmtNum(p.flash.addedM)} m
                  </span>
                  <span className={"text-sm " + (p.flash.kind === "timeout" ? "text-coral" : "text-ink-dim")}>
                    {p.flash.kind === "pearl"
                      ? "pearl. Max depth."
                      : p.flash.kind === "timeout"
                        ? "Out of air"
                        : p.flash.kind === "surfaced"
                          ? "surfaced"
                          : "just now"}
                  </span>
                  {p.flash.corrected ? (
                    <span className="rounded-full border border-ink-dim/30 px-2.5 py-0.5 text-xs text-ink-dim" data-testid="corrected-chip">
                      Corrected to <span className="font-mono text-ink">{p.flash.corrected}</span>
                    </span>
                  ) : null}
                </motion.p>
              ) : null}
            </AnimatePresence>
          </div>

          <div className="mt-8">
            <ProgressDots current={p.phase === "done" ? PROMPTS_PER_DAY + 1 : p.slot} />
          </div>

          {p.phase === "begin" || p.phase === "continue" ? (
            <div className="mt-14 flex flex-col items-center text-center">
              <h1 className="font-display text-[clamp(2rem,4.2vw,3.25rem)] leading-tight font-bold text-ink">{p.beginTitle}</h1>
              {p.beginNote ? <p className="mt-4 max-w-[34rem] text-lg text-ink-dim">{p.beginNote}</p> : null}
              <button
                ref={beginRef}
                type="button"
                data-testid="begin-button"
                onClick={p.onBegin}
                className="mt-10 rounded-xl bg-cyan px-8 py-3.5 font-display text-lg font-semibold text-[#03201d] shadow-[0_0_24px_-6px_var(--cyan)] transition hover:brightness-110 active:translate-y-px"
              >
                {p.phase === "begin" ? "Begin dive" : "Continue dive"}
              </button>
              <p className="mt-4 text-sm text-ink-dim">
                Press <kbd className="rounded border border-ink-dim/40 px-1.5 font-mono text-[13px]">Enter</kbd> to dive.
                The {Math.round(ANSWER_TIME_MS / 1000)} s clock starts on the first prompt.
              </p>
            </div>
          ) : p.phase === "error" ? (
            <div className="mt-14 flex flex-col items-center text-center" role="alert">
              <h1 className="font-display text-3xl font-bold text-ink">{p.message?.text ?? "Sonar is down."}</h1>
              {p.errorAction ? (
                <button
                  type="button"
                  onClick={p.errorAction.onClick}
                  className="mt-8 rounded-xl border border-cyan/60 px-6 py-3 text-cyan transition hover:bg-cyan/10"
                >
                  {p.errorAction.label}
                </button>
              ) : null}
            </div>
          ) : (
            <>
              <div className="mt-10 flex min-h-[7.5rem] w-full items-center justify-center lg:min-h-[8.75rem]">
                <AnimatePresence mode="wait">
                  {showPrompt && p.promptText ? (
                    <motion.h1
                      key={p.slot + ":" + p.promptText}
                      id="prompt-text"
                      data-testid="prompt-text"
                      initial={reduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
                      animate={{ opacity: p.phase === "between" ? 0.28 : 1, y: 0 }}
                      exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.2 } }}
                      transition={fade}
                      className="text-center font-display text-[clamp(1.85rem,3.4vw,3rem)] leading-[1.12] font-bold tracking-[-0.01em] text-balance text-ink drop-shadow-[0_2px_18px_rgb(0_0_0/0.35)]"
                    >
                      {p.promptText}
                    </motion.h1>
                  ) : (
                    <motion.p key="sinking" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-ink-dim">
                      {p.phase === "done" ? "Dive complete. Counting the bubbles…" : "Sinking…"}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              <div className="mt-10 w-full max-w-[860px]">
                <Timer
                  deadline={playing ? p.deadline : null}
                  totalMs={ANSWER_TIME_MS}
                  frozen={!playing}
                  onWarnSecond={p.onWarnSecond}
                  onExpire={p.onExpire}
                />
                <div className="mt-3">
                  <DiveInput
                    ref={inputRef}
                    label={p.promptText ? `Answer: ${p.promptText}` : "Answer"}
                    value={p.input}
                    onChange={p.setInput}
                    onDive={p.onDive}
                    onSurface={p.onSurface}
                    onAccept={p.acceptSuggestion}
                    disabled={inputDisabled}
                    shakeKey={p.shakeKey}
                    invalid={p.message?.kind === "invalid"}
                    describedBy="dive-status"
                  />
                </div>
              </div>

              {/* suggestion / status / choices: reserved height */}
              <div id="dive-status" className="mt-5 flex min-h-[4.5rem] w-full max-w-[860px] flex-col items-center gap-3 text-center" aria-live="polite">
                {p.cooldownLeftMs > 0 ? (
                  <p className="font-mono text-coral" data-testid="cooldown">
                    Cooldown {fmtClock(p.cooldownLeftMs)}
                  </p>
                ) : p.options && p.options.length ? (
                  <div className="flex flex-col items-center gap-3">
                    <p className="text-ink-dim">Which one did you mean?</p>
                    <div className="flex flex-wrap justify-center gap-2" data-testid="choices">
                      {p.options.map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          disabled={p.busy}
                          onClick={() => p.onChoose(o.id)}
                          className="rounded-full border border-cyan/50 px-4 py-1.5 font-mono text-cyan transition hover:bg-cyan/10 disabled:opacity-50"
                        >
                          {o.display}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : p.message ? (
                  <p
                    data-testid="dive-message"
                    className={p.message.kind === "info" ? "text-ink-dim" : "text-coral"}
                    role={p.message.kind === "invalid" ? "alert" : undefined}
                  >
                    {p.message.text}
                  </p>
                ) : p.suggestion && playing ? (
                  <p className="text-lg text-ink" data-testid="suggestion">
                    Did you mean{" "}
                    <button
                      type="button"
                      onClick={() => {
                        p.acceptSuggestion();
                        inputRef.current?.focus();
                      }}
                      className="font-mono text-cyan underline decoration-dashed decoration-1 underline-offset-[6px] hover:decoration-solid"
                    >
                      {p.suggestion}
                    </button>
                    ?
                  </p>
                ) : p.busy ? (
                  <p className="text-sm text-ink-dim">Pinging the sonar…</p>
                ) : null}
              </div>

              <p className="mt-2 text-[15px] text-ink-dim">
                <button
                  type="button"
                  data-testid="surface-link"
                  onClick={p.onSurface}
                  disabled={!playing || p.busy}
                  className="underline decoration-ink-dim/60 underline-offset-[5px] transition-colors hover:text-ink disabled:opacity-50"
                >
                  surface
                </button>{" "}
                · skip this one for 0 m
              </p>
            </>
          )}
        </div>
        {p.footer}
        <KeyHints />
      </main>

      <AnimatePresence>
        {p.zoneBanner ? (
          <motion.div
            key={p.zoneBanner.key}
            role="status"
            data-testid="zone-banner"
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.5 } }}
            className="pointer-events-none fixed inset-x-0 top-[14vh] z-30 mx-auto flex w-fit items-center gap-4 rounded-2xl border border-ink-dim/20 bg-[#030d15]/80 px-6 py-4 backdrop-blur-sm"
          >
            <ZoneCreature zone={p.zoneBanner.zone} size={48} />
            <div>
              <p className="text-xs tracking-[0.2em] text-ink-dim uppercase">Now entering</p>
              <p className="font-display text-xl font-semibold text-ink">{zoneInfo(p.zoneBanner.zone).name}</p>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
