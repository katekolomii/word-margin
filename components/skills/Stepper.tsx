import { Icon, type IconName } from "./Icon";

export type Step = { key: string; label: string; icon?: IconName };

/**
 * The progress header of a skill screen: numbered steps, a check once done.
 * With `onStep`, every step the learner has reached can be opened again.
 */
export function Stepper({
  steps,
  current,
  reached = current,
  onStep,
}: {
  steps: Step[];
  current: number;
  /** The furthest step the learner has opened. */
  reached?: number;
  onStep?: (index: number) => void;
}) {
  return (
    <ol className="mb-8 flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-x-6">
      {steps.map((s, i) => {
        const active = i === current;
        const done = i < reached && !active;
        const content = (
          <>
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
          </>
        );
        const look = `flex min-h-9 items-center gap-1.5 text-sm sm:gap-2 ${active ? "font-bold text-text" : "text-text3"}`;
        return (
          <li key={s.key} aria-current={active ? "step" : undefined}>
            {onStep && !active && i <= reached ? (
              <button type="button" onClick={() => onStep(i)} className={`${look} rounded-full hover:text-rose`}>
                {content}
              </button>
            ) : (
              <span className={look}>{content}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
