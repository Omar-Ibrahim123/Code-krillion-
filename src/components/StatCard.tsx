/** Small number-over-label card used on results and stats. */
export function StatCard({ value, label, hint, testId }: { value: React.ReactNode; label: string; hint?: string; testId?: string }) {
  return (
    <div className="rounded-2xl border border-[#2b3160]/80 bg-[#0a0d22]/72 px-6 py-5" title={hint} data-testid={testId}>
      <p className="font-mono text-[1.85rem] leading-tight text-ink">{value}</p>
      <p className="mt-1 text-sm text-ink-dim">{label}</p>
    </div>
  );
}
