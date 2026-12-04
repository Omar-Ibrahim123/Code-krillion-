function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded-[5px] border border-ink-dim/40 px-1.5 py-[1px] font-mono text-[13px] text-ink-dim">{children}</kbd>
  );
}

/** Bottom keyboard hint bar (desktop only; touch users have buttons). */
export function KeyHints({ suggestion = true }: { suggestion?: boolean }) {
  const sep = <span aria-hidden="true">·</span>;
  return (
    <p className="hidden flex-wrap items-center justify-center gap-x-2 gap-y-2 pb-6 text-[13px] text-ink-dim lg:flex">
      <Kbd>Enter</Kbd> dive {sep}
      {suggestion ? (
        <>
          <Kbd>Tab</Kbd> accept suggestion {sep}
        </>
      ) : null}
      <Kbd>Ctrl</Kbd>+<Kbd>Enter</Kbd> surface {sep}
      <Kbd>M</Kbd> sound
    </p>
  );
}
