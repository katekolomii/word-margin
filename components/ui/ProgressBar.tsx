/** A flat bar with a spoken value. Print the figure next to it as well. */
export function ProgressBar({ label, value, max = 100 }: { label: string; value: number; max?: number }) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      className="h-2 w-full overflow-hidden rounded-full bg-bg4"
    >
      <div className="h-full rounded-full bg-rose" style={{ width: `${percent}%` }} />
    </div>
  );
}
