"use client";

import { useEffect, useRef } from "react";
import {
  SECTIONS,
  sectionColors,
  sectionLabel,
  getDayDate,
  DAY_NAMES,
  type DayOfWeek,
  type Section,
} from "@/lib/planner";
import { sectionIcons } from "./section-icons";

const FULL_DAY = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export default function AddActivityModal({
  monday,
  day,
  selected,
  existing,
  onToggle,
  onCancel,
  onConfirm,
  pending,
}: {
  monday: Date;
  day: DayOfWeek;
  selected: Section[];
  existing: Section[];
  onToggle: (s: Section) => void;
  onCancel: () => void;
  onConfirm: () => void;
  pending: boolean;
}) {
  const date = getDayDate(monday, day);
  const dateFmt = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
  }).format(date);

  const dialogRef = useRef<HTMLDivElement>(null);

  // Close on Escape and move focus into the dialog when it opens.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onCancel();
    }
    document.addEventListener("keydown", onKeyDown);
    dialogRef.current?.focus();
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(26,23,48,.3)] px-6 backdrop-blur-[3px]"
      onClick={onCancel}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-activity-title"
        tabIndex={-1}
        className="w-[320px] rounded-[20px] border-[.5px] border-border bg-bg2 p-6 shadow-[0_8px_40px_rgba(91,79,181,.15)] outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          id="add-activity-title"
          className="mb-1 font-serif text-[18px] font-normal text-text"
        >
          Add activity
        </div>
        <div className="mb-[18px] text-[11px] text-text3">
          {FULL_DAY[day]}, {dateFmt} — choose one or more sections
        </div>

        <div className="mb-[18px] grid grid-cols-2 gap-2">
          {SECTIONS.map((section) => {
            const colors = sectionColors[section];
            const Icon = sectionIcons[section];
            const already = existing.includes(section);
            const on = selected.includes(section);
            return (
              <button
                key={section}
                type="button"
                aria-pressed={on}
                disabled={already}
                title={already ? "Already scheduled this day" : undefined}
                onClick={() => onToggle(section)}
                className={[
                  "flex items-center gap-[10px] rounded-[11px] border-[.5px] px-3 py-[10px] text-left transition-colors duration-150",
                  already
                    ? "cursor-not-allowed border-border2 opacity-50"
                    : on
                      ? "border-violet-border bg-violet-dim"
                      : "border-border2 hover:border-border",
                ].join(" ")}
              >
                <span
                  className="flex size-7 shrink-0 items-center justify-center rounded-[8px] [&_svg]:size-[14px]"
                  style={{ background: colors.dim, color: colors.fg }}
                >
                  <Icon />
                </span>
                <span className="flex-1 text-[12px] font-medium text-text">
                  {sectionLabel(section)}
                </span>
                {already ? (
                  <span className="shrink-0 text-[9px] uppercase tracking-[.05em] text-text3">
                    Added
                  </span>
                ) : (
                  <span
                    className={[
                      "flex size-[16px] shrink-0 items-center justify-center rounded-full text-[10px] leading-none transition-colors duration-150",
                      on
                        ? "bg-violet text-white"
                        : "border-[.5px] border-border2 text-transparent",
                    ].join(" ")}
                  >
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-[10px] border-[.5px] border-border2 py-[10px] text-[12px] text-text2 transition-colors duration-150 hover:bg-bg3"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={selected.length === 0 || pending}
            className="flex-1 rounded-[10px] bg-violet py-[10px] text-[12px] text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-50"
          >
            {pending
              ? "Adding…"
              : selected.length > 1
                ? `Add ${selected.length} to ${DAY_NAMES[day]}`
                : `Add to ${DAY_NAMES[day]}`}
          </button>
        </div>
      </div>
    </div>
  );
}
