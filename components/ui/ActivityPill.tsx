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
}: {
  activity: PlannedActivity;
  onRemove: (id: string) => void;
}) {
  const { section, completed } = activity;
  const colors = sectionColors[section];
  const Icon = sectionIcons[section];

  function remove(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    onRemove(activity.id);
  }

  return (
    <Link
      href={sectionHref(section)}
      onContextMenu={remove}
      className="group/pill relative flex items-center gap-[6px] rounded-[8px] px-2 py-[6px] text-[11px] transition-opacity duration-150 hover:opacity-[.78]"
      style={{
        background: colors.pillBg,
        color: colors.fg,
        opacity: completed ? 0.55 : undefined,
      }}
    >
      <span
        className="flex size-[18px] shrink-0 items-center justify-center rounded-[5px] [&_svg]:size-[10px]"
        style={{ background: colors.iconBg }}
      >
        <Icon />
      </span>
      <span className={`flex-1 ${completed ? "line-through" : ""}`}>
        {sectionLabel(section)}
      </span>
      <span className="ml-auto text-[11px]">{completed ? "✓" : "→"}</span>

      <button
        type="button"
        onClick={remove}
        aria-label={`Remove ${sectionLabel(section)}`}
        title="Remove"
        className="absolute right-1 top-1/2 hidden -translate-y-1/2 size-[16px] items-center justify-center rounded-full bg-bg2 text-[12px] leading-none text-text3 shadow-sm hover:text-rose group-hover/pill:flex [@media(hover:none)]:flex"
      >
        ×
      </button>
    </Link>
  );
}
