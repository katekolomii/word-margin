"use client";

type FlipSide = {
  label: string;
  labelClass: string;
  children: React.ReactNode;
  hint: string;
};

export function VocabFlipCard({
  flipped,
  onFlip,
  front,
  back,
}: {
  flipped: boolean;
  onFlip: () => void;
  front: FlipSide;
  back: FlipSide;
}) {
  return (
    <button
      type="button"
      onClick={onFlip}
      className="mb-5 block w-full text-left"
      style={{ perspective: 1000 }}
      aria-label={flipped ? "Hide answer" : "Show answer"}
    >
      <div
        className="relative min-h-[220px] w-full transition-transform duration-500"
        style={{
          transformStyle: "preserve-3d",
          transform: flipped ? "rotateY(180deg)" : "none",
        }}
      >
        <div
          className="absolute inset-0 flex flex-col justify-between rounded-[16px] border-[.5px] border-border bg-bg2 p-6 shadow-card"
          style={{ backfaceVisibility: "hidden" }}
        >
          <span className={`text-[10px] font-bold uppercase tracking-[.08em] ${front.labelClass}`}>
            {front.label}
          </span>
          <div>{front.children}</div>
          <span className="text-[11px] text-text3">{front.hint}</span>
        </div>
        <div
          className="absolute inset-0 flex flex-col justify-between rounded-[16px] border-[.5px] border-[rgba(123,110,200,.35)] bg-bg2 p-6 shadow-card"
          style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
        >
          <span className={`text-[10px] font-bold uppercase tracking-[.08em] ${back.labelClass}`}>
            {back.label}
          </span>
          <div>{back.children}</div>
          <span className="text-[11px] text-text3">{back.hint}</span>
        </div>
      </div>
    </button>
  );
}
