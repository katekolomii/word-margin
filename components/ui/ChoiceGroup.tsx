"use client";

/** A row of choices where one is active: level, genre, week/month, filters. */
export function ChoiceGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={[
              "min-h-9 rounded-full border px-3 text-sm transition-colors duration-150",
              active
                ? "border-rose bg-rose-dim font-bold text-rose"
                : "border-field bg-bg2 text-text2 hover:bg-bg3 hover:text-text",
            ].join(" ")}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
