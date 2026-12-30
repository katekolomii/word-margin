import type { CSSProperties, ReactNode } from "react";
import { Icon } from "@/components/skills/Icon";

type Tone = "error" | "success" | "warning" | "info";

const TONES: Record<Tone, { className: string; icon: "info" | "check" }> = {
  error: { className: "border-error-border bg-error-dim text-error", icon: "info" },
  success: { className: "border-green-border bg-green-dim text-green", icon: "check" },
  info: { className: "border-border bg-rose-dim text-text", icon: "info" },
  warning: { className: "border-amber-border bg-amber-dim text-amber", icon: "info" },
};

/** One inline message. Errors interrupt a screen reader; the rest wait their turn. */
export function Notice({
  tone,
  children,
  action,
  style,
}: {
  tone: Tone;
  children: ReactNode;
  action?: ReactNode;
  style?: CSSProperties;
}) {
  const { className, icon } = TONES[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex flex-wrap items-center gap-3 rounded-md border px-4 py-3 text-sm ${className}`}
      style={style}
    >
      <Icon name={icon} size={18} className="shrink-0" />
      <span className="min-w-0 flex-1 basis-48">{children}</span>
      {action}
    </div>
  );
}
