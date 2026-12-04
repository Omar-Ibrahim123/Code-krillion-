/** The lowercase "trench" wordmark: Space Grotesk, with "ch" lit in cyan like a lure in the dark. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={`font-display font-bold tracking-tight text-ink select-none ${className ?? ""}`}
      aria-label="trench"
      role="img"
    >
      <span aria-hidden="true">
        tren<span className="text-cyan [text-shadow:0_0_12px_rgb(63_242_220/0.45)]">ch</span>
      </span>
    </span>
  );
}
