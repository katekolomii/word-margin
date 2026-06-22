"use client";

import { useState } from "react";
import {
  sectionColors,
  sectionLabel,
  type Section,
  type WeeklyTarget,
} from "@/lib/planner";
import { sectionIcons } from "./section-icons";

export default function TargetsCard({
  targets,
  onUpdateTarget,
}: {
  targets: WeeklyTarget[];
  onUpdateTarget: (section: Section, target: number) => void;
}) {
  const [editing, setEditing] = useState<Section | null>(null);

  return (
    <div className="rounded-[16px] border-[.5px] border-border bg-bg2 px-5 py-[18px]">
      <div className="mb-[14px] font-serif text-[16px] font-normal text-text">
        Weekly targets
      </div>
      <div className="grid grid-cols-3 gap-2">
        {targets.map(({ section, target, completed }) => {
          const colors = sectionColors[section];
          const Icon = sectionIcons[section];
          const pct = target > 0 ? Math.min(100, (completed / target) * 100) : 0;

          return (
            <div key={section} className="rounded-[11px] bg-bg3 px-3 py-[10px]">
              <div className="mb-[7px] flex items-center justify-between">
                <div className="text-[11px] font-medium text-text">
                  {sectionLabel(section)}
                </div>
                <div
                  className="flex size-[22px] items-center justify-center rounded-[6px] [&_svg]:size-[12px]"
                  style={{ background: colors.dim, color: colors.fg }}
                >
                  <Icon />
                </div>
              </div>
              <div className="flex items-center gap-[7px]">
                <div className="h-1 flex-1 overflow-hidden rounded-[2px] bg-bg4">
                  <div
                    className="h-full rounded-[2px] transition-[width] duration-300"
                    style={{ width: `${pct}%`, background: colors.fg }}
                  />
                </div>
                {editing === section ? (
                  <input
                    type="number"
                    min={0}
                    max={99}
                    defaultValue={target}
                    autoFocus
                    onBlur={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (!Number.isNaN(v) && v !== target) {
                        onUpdateTarget(section, Math.max(0, Math.min(99, v)));
                      }
                      setEditing(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                      if (e.key === "Escape") setEditing(null);
                    }}
                    className="w-[42px] rounded-[5px] border-[.5px] border-border bg-bg2 px-1 py-px text-[10px] text-text outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditing(section)}
                    title="Click to edit target"
                    className="whitespace-nowrap text-[10px] text-text3 transition-colors duration-150 hover:text-violet"
                  >
                    {completed} / {target}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
