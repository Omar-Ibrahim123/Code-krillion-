"use client";

import { useAnimate, useReducedMotion } from "framer-motion";
import { forwardRef, useCallback, useEffect, useState } from "react";
import { INPUT_MAX_CHARS } from "@/src/config/game";

type Props = {
  value: string;
  onChange: (v: string) => void;
  onDive: () => void;
  onSurface: () => void;
  /** Return true if a suggestion was accepted (Tab is then swallowed). */
  onAccept: () => boolean;
  disabled?: boolean;
  /** Change it to shake the input once (invalid answer). */
  shakeKey?: number;
  invalid?: boolean;
  describedBy?: string;
  label: string;
};

/**
 * The wide monospace answer field: centred text, cyan underline and a block cursor.
 * The real caret is hidden; a zero-width marker after the caret position draws the block,
 * so centring is unaffected. Font size shrinks with length so 60 chars still fit.
 */
export const DiveInput = forwardRef<HTMLInputElement, Props>(function DiveInput(
  { value, onChange, onDive, onSurface, onAccept, disabled, shakeKey = 0, invalid, describedBy, label },
  ref,
) {
  const reduced = useReducedMotion();
  const [focused, setFocused] = useState(false);
  const [caret, setCaret] = useState<number | null>(null);
  const [scope, animate] = useAnimate<HTMLDivElement>();

  useEffect(() => {
    if (!shakeKey || reduced || !scope.current) return;
    void animate(scope.current, { x: [0, -12, 10, -7, 5, -2, 0] }, { duration: 0.42, ease: "easeOut" });
  }, [shakeKey, reduced, animate, scope]);

  const syncCaret = useCallback((el: HTMLInputElement) => {
    setCaret(el.selectionStart === el.selectionEnd ? el.selectionStart : null);
  }, []);

  const pos = caret === null ? value.length : Math.min(caret, value.length);
  const before = value.slice(0, pos);
  const after = value.slice(pos);
  const chars = Math.max(14, value.length + 1);
  const fontSize = `min(2.5rem, calc(100cqw / ${(0.61 * chars).toFixed(2)}))`;

  return (
    <div ref={scope} className="relative w-full [container-type:inline-size]">
      <input
        ref={ref}
        data-testid="dive-input"
        aria-label={label}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="go"
        maxLength={INPUT_MAX_CHARS}
        disabled={disabled}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          syncCaret(e.target);
        }}
        onSelect={(e) => syncCaret(e.currentTarget)}
        onFocus={(e) => {
          setFocused(true);
          syncCaret(e.currentTarget);
        }}
        onBlur={() => setFocused(false)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            onSurface();
          } else if (e.key === "Enter") {
            e.preventDefault();
            onDive();
          } else if (e.key === "Tab" && !e.shiftKey) {
            if (onAccept()) e.preventDefault();
          }
        }}
        style={{ fontSize, caretColor: "transparent" }}
        className={
          "block h-[1.9em] min-h-14 w-full bg-transparent pb-2 text-center font-mono leading-none text-ink outline-none placeholder:text-ink-dim/60 disabled:opacity-60 " +
          "border-b-2 transition-colors " +
          (invalid ? "border-coral" : "border-cyan shadow-[0_6px_10px_-8px_var(--cyan)]") +
          " focus-visible:outline-none"
        }
      />
      {/* block cursor overlay */}
      <div
        aria-hidden="true"
        style={{ fontSize }}
        className="pointer-events-none absolute inset-0 flex h-[1.9em] min-h-14 items-center justify-center pb-2 font-mono leading-none whitespace-pre"
      >
        <span className="invisible">{before}</span>
        <span className="relative inline-block h-[1em] w-0">
          {focused && !disabled ? (
            <span className="trench-caret absolute top-[-0.05em] left-[0.04em] h-[1.1em] w-[0.55em] bg-cyan" />
          ) : null}
        </span>
        <span className="invisible">{after}</span>
      </div>
      <style>{`
        @keyframes trench-caret-blink { 0%, 55% { opacity: 1 } 56%, 100% { opacity: 0.15 } }
        .trench-caret { animation: trench-caret-blink 1.05s steps(1, end) infinite; }
        @media (prefers-reduced-motion: reduce) { .trench-caret { animation: none; opacity: 1; } }
      `}</style>
    </div>
  );
});
