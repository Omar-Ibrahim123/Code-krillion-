"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  DiveResponseSchema,
  SuggestResponseSchema,
  SurfaceResponseSchema,
  TodayResponseSchema,
  type Answer,
  type PracticeResponse,
  type TodayResponse,
} from "@/src/contracts/api";
import { ANSWER_TIME_MS, BETWEEN_PROMPTS_MS, PROMPTS_PER_DAY, type Zone } from "@/src/config/game";
import { zoneForDepth } from "@/src/engine/rarity";
import { sfx } from "@/src/audio/sfx";
import { apiFetch, postJson, StartWithTextSchema } from "./lib/api";
import { isEditableTarget } from "./lib/hooks";
import type { Flash, StageMessage, StagePhase, StageProps } from "./PlayStage";

export type DiveMode = { kind: "today" } | { kind: "practice"; data: PracticeResponse };

/** The score stays up for the whole fall. */
const FLASH_MS = BETWEEN_PROMPTS_MS;
const BANNER_MS = 2_600;
const SUGGEST_DEBOUNCE_MS = 250;

export type PracticeEntry = { slot: number; prompt: string; answer: Answer };

/**
 * The dive state machine shared by Today and practice dives:
 * begin → starting → playing → between → starting … → done.
 * Today talks to /api/start, /api/dive, /api/surface; practice keeps the clock in the browser
 * and only asks /api/dive (with practiceDate) for a verdict. Nothing practice-side is stored.
 */
export function useDiveGame(mode: DiveMode) {
  const router = useRouter();
  const practice = mode.kind === "practice" ? mode.data : null;

  const [phase, setPhase] = useState<StagePhase>(practice ? "begin" : "loading");
  const [today, setToday] = useState<TodayResponse | null>(null);
  const [slot, setSlot] = useState(1);
  const [depthM, setDepthM] = useState(0);
  const [promptText, setPromptText] = useState("");
  const [deadline, setDeadline] = useState<number | null>(null);
  const [input, setInputRaw] = useState("");
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [options, setOptions] = useState<{ id: string; display: string }[] | null>(null);
  const [message, setMessage] = useState<StageMessage>(null);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [cooldownLeftMs, setCooldownLeftMs] = useState(0);
  const [busy, setBusy] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [zoneBanner, setZoneBanner] = useState<{ key: number; zone: Zone } | null>(null);
  const [practiceLog, setPracticeLog] = useState<PracticeEntry[]>([]);
  /** What "Try again" does on the error card: reload the day, or start this question. */
  const [retry, setRetry] = useState<"load" | number>("load");

  const busyRef = useRef(false);
  const expiredWhileBusy = useRef(false);
  const timers = useRef<number[]>([]);
  const depthRef = useRef(0);
  const slotRef = useRef(1);
  const phaseRef = useRef<StagePhase>(phase);
  const promptRef = useRef("");
  const keySeq = useRef(0);

  useEffect(() => {
    phaseRef.current = phase;
    slotRef.current = slot;
    depthRef.current = depthM;
    promptRef.current = promptText;
  });

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
  }, []);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((id) => window.clearTimeout(id));
  }, []);

  const date = practice ? practice.date : (today?.date ?? "");
  const number = practice ? practice.number : (today?.number ?? 0);

  // ---------- loading Today ----------
  const load = useCallback(async () => {
    if (practice) return;
    const r = await apiFetch("/api/today", TodayResponseSchema);
    if (!r.ok) {
      setMessage({ kind: "error", text: r.status === 503 ? r.error : "Lost the connection. Try again." });
      setRetry("load");
      setPhase("error");
      return;
    }
    const t = r.data;
    setToday(t);
    setDepthM(t.depthM);
    setMessage(null);
    setOptions(null);
    setBusy(false);
    busyRef.current = false;
    if (t.currentSlot > PROMPTS_PER_DAY) {
      setSlot(PROMPTS_PER_DAY + 1);
      setPhase("done");
      router.replace(`/results/${t.date}`);
      return;
    }
    setSlot(t.currentSlot);
    if (t.started && t.deadlineAt) {
      const offset = Date.parse(t.serverNow) - Date.now();
      setPromptText(t.prompts[t.currentSlot - 1]?.text ?? "");
      setDeadline(Date.parse(t.deadlineAt) - offset);
      setPhase("playing");
    } else {
      setPromptText("");
      setDeadline(null);
      setPhase(t.started ? "continue" : "begin");
    }
  }, [practice, router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch
    void load();
  }, [load]);

  // ---------- starting a prompt ----------
  const startSlot = useCallback(
    async (n: number) => {
      setPhase("starting");
      setPromptText("");
      setSlot(n);
      setInputRaw("");
      setSuggestion(null);
      setOptions(null);
      setMessage(null);
      setCooldownUntil(0);
      expiredWhileBusy.current = false;
      if (practice) {
        setPromptText(practice.prompts.find((p) => p.slot === n)?.text ?? "");
        setDeadline(Date.now() + ANSWER_TIME_MS);
        setPhase("playing");
        return;
      }
      const r = await postJson("/api/start", StartWithTextSchema, { slot: n });
      if (!r.ok) {
        if (r.status === 409) return void load();
        setMessage({ kind: "error", text: r.status === 0 ? r.error : "Couldn't start the clock." });
        setRetry(n);
        setPhase("error");
        return;
      }
      const offset = Date.parse(r.data.serverNow) - Date.now();
      setPromptText(r.data.text);
      setDeadline(Date.parse(r.data.deadlineAt) - offset);
      setPhase("playing");
    },
    [practice, load],
  );

  const begin = useCallback(() => {
    sfx.unlock();
    if (phaseRef.current !== "begin" && phaseRef.current !== "continue") return;
    sfx.play("boot", { depthM: depthRef.current });
    void startSlot(slotRef.current);
  }, [startSlot]);

  // Enter starts the dive from anywhere on the begin / continue card.
  useEffect(() => {
    if (phase !== "begin" && phase !== "continue") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.repeat) return;
      const t = e.target;
      if (isEditableTarget(t) || (t instanceof HTMLElement && (t.tagName === "BUTTON" || t.tagName === "A"))) return;
      if (document.querySelector("dialog[open]")) return;
      e.preventDefault();
      begin();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, begin]);

  // Audio needs a gesture; a reload mid-prompt never presses "Begin".
  useEffect(() => {
    const unlock = () => sfx.unlock();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  // ---------- an answer locked (valid, surfaced or out of air) ----------
  const afterLock = useCallback(
    (answer: Answer, newDepth: number, nextSlot: number, kind: Flash["kind"], corrected?: string) => {
      const prev = depthRef.current;
      const added = answer.depthAddedM;
      keySeq.current += 1;
      const k = keySeq.current;
      setDepthM(newDepth);
      setFlash({ key: k, addedM: added, kind, tier: kind === "pearl" ? "pearl" : answer.tier, corrected });
      later(() => setFlash((f) => (f?.key === k ? null : f)), FLASH_MS);
      setInputRaw("");
      setSuggestion(null);
      setOptions(null);
      setMessage(null);
      setDeadline(null);
      setPhase("between");

      if (kind === "valid" || kind === "pearl") {
        sfx.play("sink", { depthM: newDepth, depthAddedM: added });
        if (kind === "pearl") sfx.play("pearl", { depthM: newDepth });
        else sfx.play("tier", { depthM: newDepth, tier: answer.tier === "surfaced" ? undefined : answer.tier });
      } else {
        sfx.play("surface", { depthM: newDepth });
      }
      const zPrev = zoneForDepth(prev);
      const zNew = zoneForDepth(newDepth);
      if (zNew !== zPrev) {
        sfx.play("zone", { depthM: newDepth });
        setZoneBanner({ key: k, zone: zNew });
        later(() => setZoneBanner((b) => (b?.key === k ? null : b)), BANNER_MS);
      }

      if (practice) {
        setPracticeLog((log) => [...log.filter((e) => e.slot !== answer.slot), { slot: answer.slot, prompt: promptRef.current, answer }]);
      }

      later(() => {
        if (nextSlot <= PROMPTS_PER_DAY) {
          void startSlot(nextSlot);
        } else {
          setSlot(PROMPTS_PER_DAY + 1);
          setPhase("done");
          if (!practice && today) router.push(`/results/${today.date}`);
        }
      }, BETWEEN_PROMPTS_MS);
    },
    [later, practice, router, startSlot, today],
  );

  // ---------- surfacing ----------
  const surface = useCallback(
    async (timeout = false) => {
      if (phaseRef.current !== "playing") return;
      if (busyRef.current) {
        if (timeout) expiredWhileBusy.current = true;
        return;
      }
      const s = slotRef.current;
      if (practice) {
        const answer: Answer = {
          slot: s,
          status: "surfaced",
          raw: "",
          display: "",
          correction: "none",
          tier: "surfaced",
          points: 0,
          depthAddedM: 0,
          isPearl: false,
          share: 0,
          live: false,
        };
        afterLock(answer, depthRef.current, s + 1, timeout ? "timeout" : "surfaced");
        return;
      }
      busyRef.current = true;
      setBusy(true);
      const r = await postJson("/api/surface", SurfaceResponseSchema, timeout ? { slot: s, timeout: true } : { slot: s });
      busyRef.current = false;
      setBusy(false);
      if (!r.ok) {
        if (r.status === 409) return void load();
        setMessage({ kind: "error", text: "Couldn't surface. Lost the connection. Try again." });
        return;
      }
      afterLock(r.data.answer, r.data.depthM, r.data.nextSlot, timeout ? "timeout" : "surfaced");
    },
    [afterLock, load, practice],
  );

  // ---------- diving ----------
  const dive = useCallback(
    async (picked?: string) => {
      if (phaseRef.current !== "playing" || busyRef.current) return;
      // Enter again on a single "did you mean" takes it (editing the text clears the offer).
      const choice = picked ?? (options?.length === 1 ? options[0].id : undefined);
      if (cooldownUntil > Date.now()) return;
      const text = input.trim();
      if (!text) {
        setMessage({ kind: "info", text: "Type an answer first, or skip." });
        return;
      }
      const s = slotRef.current;
      sfx.play("submit", { depthM: depthRef.current });
      busyRef.current = true;
      setBusy(true);
      setMessage(null);
      setSuggestion(null);
      const body = { slot: s, text, ...(choice ? { choice } : {}), ...(practice ? { practiceDate: practice.date } : {}) };
      const r = await postJson("/api/dive", DiveResponseSchema, body);
      busyRef.current = false;
      setBusy(false);
      // The player may have moved on (clock ran out and surfaced) while we waited.
      if (slotRef.current !== s || phaseRef.current !== "playing") return;

      let locked = false;
      if (!r.ok) {
        setMessage({ kind: "error", text: r.status === 429 ? r.error : r.status === 0 ? r.error : "Lost the connection. Try again." });
        if (r.retryAfterMs) setCooldownUntil(Date.now() + r.retryAfterMs);
      } else {
        const d = r.data;
        switch (d.status) {
          case "valid":
            locked = true;
            setOptions(null);
            afterLock(
              d.answer,
              practice ? depthRef.current + d.answer.depthAddedM : d.depthM,
              practice ? s + 1 : d.nextSlot,
              d.answer.isPearl ? "pearl" : "valid",
              d.correctedFrom ? d.answer.display : undefined,
            );
            break;
          case "timeout":
            locked = true;
            afterLock(d.answer, d.depthM, d.nextSlot, "timeout");
            break;
          case "choose":
            setOptions(d.options);
            break;
          case "invalid":
            setOptions(null);
            setMessage({ kind: "invalid", text: d.reason });
            setShakeKey((k) => k + 1);
            sfx.play("invalid", { depthM: depthRef.current });
            break;
          case "locked":
            locked = true;
            void load();
            break;
          case "cooldown":
            setCooldownUntil(Date.now() + d.retryAfterMs);
            break;
          case "unavailable":
            setMessage({ kind: "error", text: "Lost the connection. Try again." });
            break;
        }
      }
      if (!locked && expiredWhileBusy.current) {
        expiredWhileBusy.current = false;
        void surface(true);
      }
    },
    [afterLock, cooldownUntil, input, load, options, practice, surface],
  );

  // ---------- cooldown countdown ----------
  useEffect(() => {
    if (!cooldownUntil) return;
    const tick = () => {
      const left = Math.max(0, cooldownUntil - Date.now());
      setCooldownLeftMs(left);
      if (left <= 0) setCooldownUntil(0);
    };
    const id = window.setInterval(tick, 250);
    const first = window.setTimeout(tick, 0);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(first);
    };
  }, [cooldownUntil]);

  // ---------- suggestions ----------
  const setInput = useCallback((v: string) => {
    setInputRaw(v);
    setSuggestion(null);
    setMessage((m) => (m?.kind === "invalid" || m?.kind === "info" ? null : m));
    setOptions(null);
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;
    const q = input.trim();
    if (q.length < 3) return;
    const ctrl = new AbortController();
    const id = window.setTimeout(async () => {
      const params = new URLSearchParams({ slot: String(slot), q });
      if (practice) params.set("date", practice.date);
      const r = await apiFetch(`/api/suggest?${params}`, SuggestResponseSchema, { signal: ctrl.signal });
      if (ctrl.signal.aborted || !r.ok) return;
      const sug = r.data.suggestion;
      setSuggestion(sug && sug.toLowerCase() !== q.toLowerCase() ? sug : null);
    }, SUGGEST_DEBOUNCE_MS);
    return () => {
      ctrl.abort();
      window.clearTimeout(id);
    };
  }, [input, slot, phase, practice]);

  const acceptSuggestion = useCallback(() => {
    if (!suggestion) return false;
    setInputRaw(suggestion);
    setSuggestion(null);
    return true;
  }, [suggestion]);

  // Esc dismisses the "did you mean" chips and hints.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      setOptions(null);
      setSuggestion(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const stage: Omit<StageProps, "beginTitle" | "beginNote"> = {
    phase,
    slot,
    depthM,
    promptText,
    onBegin: begin,
    input,
    setInput,
    onDive: () => void dive(),
    onSurface: () => void surface(false),
    suggestion,
    acceptSuggestion,
    options,
    onChoose: (id) => void dive(id),
    message,
    cooldownLeftMs: cooldownUntil ? cooldownLeftMs : 0,
    busy,
    shakeKey,
    flash,
    zoneBanner,
    deadline,
    onWarnSecond: () => sfx.play("tick", { depthM: depthRef.current }),
    onExpire: () => void surface(true),
    errorAction: { label: "Try again", onClick: () => void (retry === "load" ? load() : startSlot(retry)) },
  };

  return { stage, today, date, number, depthM, practiceLog };
}
