"use client";

import { forwardRef } from "react";
import { INPUT_MAX_CHARS } from "@/src/config/game";

type Props = {
  value: string;
  onChange: (v: string) => void;
  onDive: () => void;
  onSurface: () => void;
  /** Return true if a suggestion was accepted (Tab is then swallowed). */
  onAccept: () => boolean;
  disabled?: boolean;
  /** Change it to shake the field once (invalid answer). */
  shakeKey?: number;
  invalid?: boolean;
  describedBy?: string;
  label: string;
};

export const AnswerInput = forwardRef<HTMLInputElement, Props>(function AnswerInput(
  { value, onChange, onDive, onSurface, onAccept, disabled, shakeKey = 0, invalid, describedBy, label },
  ref,
) {
  return (
    <div
      className="inset flex min-w-0 flex-1 items-center"
      // restart the shake without remounting the input (that would drop focus)
      ref={(el) => {
        if (!el || el.dataset.shake === String(shakeKey)) return;
        el.dataset.shake = String(shakeKey);
        if (!shakeKey) return;
        el.classList.remove("nope");
        void el.offsetWidth;
        el.classList.add("nope");
      }}
    >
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
        // readOnly rather than disabled: phones keep their keyboard open between questions
        readOnly={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            onSurface();
          } else if (e.key === "Enter" && !e.repeat) {
            e.preventDefault();
            onDive();
          } else if (e.key === "Tab" && !e.shiftKey) {
            if (onAccept()) e.preventDefault();
          }
        }}
        style={{ caretShape: "block", caretColor: "var(--color-blue)" } as React.CSSProperties}
        className="h-[60px] w-full min-w-0 border-0 bg-transparent px-5 font-body text-[22px] text-ink sm:text-[27.5px]"
      />
    </div>
  );
});
