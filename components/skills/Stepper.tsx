import { Icon, type IconName } from "./Icon";

export type Step = { key: string; label: string; icon: IconName };

/** The progress header of a skill screen: numbered steps, a check once done. */
export function Stepper({ steps, current }: { steps: Step[]; current: number }) {
  return (
    <ol className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3">
      {steps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li
            key={s.key}
            aria-current={active ? "step" : undefined}
            className={`flex items-center gap-2 text-sm ${active ? "font-bold text-text" : "text-text3"}`}
          >
            <span
              className={[
                "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs tabular-nums",
                active ? "border-rose bg-rose text-white" : done ? "border-green text-green" : "border-field",
              ].join(" ")}
            >
              {done ? <Icon name="check" size={14} /> : i + 1}
            </span>
            {s.label}
            {done && <span className="sr-only">, done</span>}
          </li>
        );
      })}
    </ol>
  );
}
