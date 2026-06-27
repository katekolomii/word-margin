"use client";

import Link from "next/link";
import {
  sectionColors,
  sectionHref,
  sectionLabel,
  type PlannedActivity,
} from "@/lib/planner";
import { sectionIcons } from "./section-icons";

export default function ActivityPill({
  activity,
  onRemove,
  onToggleComplete,
}: {
  activity: PlannedActivity;
  onRemove: (id: string) => void;
  onToggleComplete: (activity: PlannedActivity) => void;
}) {
  const { section, completed } = activity;
  const colors = sectionColors[section];
  const Icon = sectionIcons[section];

  // The pill is a plain container (NOT an <a>) so the checkbox/remove buttons
  // are real, reliably-clickable siblings. An absolutely-positioned link sits
  // underneath as the "open this skill" affordance for the label/icon area.
  return (
    <div
      onContextMenu={(e) => {
        e.preventDefault();
        onRemove(activity.id);
      }}
      className="group/pill relative flex items-center gap-[6px] rounded-[8px] px-2 py-[6px] text-[11px]"
      style={{
        background: colors.pillBg,
        color: colors.fg,
        opacity: completed ? 0.55 : undefined,
      }}
    >
      <Link
        href={sectionHref(section)}
        aria-label={`Open ${sectionLabel(section)}`}
        className="absolute inset-0 rounded-[8px] transition-opacity duration-150 hover:opacity-[.7]"
      />

      <span
        className="pointer-events-none relative flex size-[18px] shrink-0 items-center justify-center rounded-[5px] [&_svg]:size-[10px]"
        style={{ background: colors.iconBg }}
      >
        <Icon />
      </span>
      <span
        className={`pointer-events-none relative flex-1 ${completed ? "line-through" : ""}`}
      >
        {sectionLabel(section)}
      </span>

      <button
        type="button"
        onClick={() => onToggleComplete(activity)}
        aria-label={
          completed
            ? `Mark ${sectionLabel(section)} not done`
            : `Mark ${sectionLabel(section)} done`
        }
        title={completed ? "Mark not done" : "Mark done"}
        className="relative z-10 flex size-[18px] shrink-0 cursor-pointer items-center justify-center rounded-full border-[1.5px] text-[11px] leading-none transition-colors hover:brightness-95"
        style={{
          borderColor: completed ? colors.fg : "var(--text3)",
          background: completed ? colors.fg : "var(--bg2)",
          color: completed ? "#fff" : "var(--text3)",
        }}
      >
        {completed ? "✓" : ""}
      </button>

      <button
        type="button"
        onClick={() => onRemove(activity.id)}
        aria-label={`Remove ${sectionLabel(section)}`}
        title="Remove"
        className="absolute right-[2px] top-[2px] z-10 hidden size-[15px] cursor-pointer items-center justify-center rounded-full bg-bg2 text-[11px] leading-none text-text3 shadow-sm hover:text-rose group-hover/pill:flex [@media(hover:none)]:flex"
      >
        ×
      </button>
    </div>
  );
}
