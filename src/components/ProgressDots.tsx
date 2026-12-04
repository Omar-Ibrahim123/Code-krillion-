import { PROMPTS_PER_DAY } from "@/src/config/game";

/** "4 / 6" and six plain dots: filled = done, ring = current. Never shows answers or tiers. */
export function ProgressDots({ current, total = PROMPTS_PER_DAY }: { current: number; total?: number }) {
  const shown = Math.min(current, total);
  return (
    <div className="flex flex-col items-center gap-3" data-testid="progress">
      <p className="font-mono text-[15px] tracking-[0.3em] text-ink-dim" aria-label={`Prompt ${shown} of ${total}`}>
        {shown} / {total}
      </p>
      <ol className="flex items-center gap-[11px]" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => {
          const slot = i + 1;
          const done = slot < current;
          const now = slot === current;
          return (
            <li
              key={slot}
              data-state={done ? "done" : now ? "current" : "todo"}
              className={
                "block size-[10px] rounded-full " +
                (done
                  ? "bg-cyan shadow-[0_0_8px_var(--cyan)]"
                  : now
                    ? "border-[1.5px] border-cyan shadow-[0_0_6px_var(--cyan)]"
                    : "border border-ink-dim/50")
              }
            />
          );
        })}
      </ol>
    </div>
  );
}
