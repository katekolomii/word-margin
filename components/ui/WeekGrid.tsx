"use client";

import {
  DAY_NAMES,
  getDayDate,
  toISODate,
  type DayOfWeek,
  type PlannedActivity,
} from "@/lib/planner";
import { PlusIcon } from "@/app/(app)/_components/icons";
import ActivityPill from "./ActivityPill";

const DAYS: DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];

export default function WeekGrid({
  monday,
  activities,
  today,
  onAddClick,
  onRemove,
  onToggleComplete,
}: {
  monday: Date;
  activities: PlannedActivity[];
  today: Date;
  onAddClick: (day: DayOfWeek) => void;
  onRemove: (id: string) => void;
  onToggleComplete: (activity: PlannedActivity) => void;
}) {
  const todayISO = toISODate(today);

  return (
    <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-7">
      {DAYS.map((day) => {
        const date = getDayDate(monday, day);
        const isToday = toISODate(date) === todayISO;
        const dayActivities = activities.filter((a) => a.dayOfWeek === day);

        return (
          <div
            key={day}
            className={[
              "flex min-h-[140px] flex-col overflow-hidden rounded-[14px] border-[.5px] bg-bg2 transition-colors duration-150 md:min-h-[180px]",
              isToday
                ? "border-violet shadow-[0_0_0_2px_var(--color-violet-dim)]"
                : "border-border2 hover:border-border",
            ].join(" ")}
          >
            <div className="flex items-center justify-between border-b-[.5px] border-border2 px-[10px] pb-2 pt-[10px]">
              <div
                className={[
                  "text-[10px] font-bold uppercase tracking-[.07em]",
                  isToday ? "text-violet" : "text-text3",
                ].join(" ")}
              >
                {DAY_NAMES[day]}
              </div>
              <div
                className={[
                  "text-[12px]",
                  isToday ? "font-bold text-violet" : "text-text2",
                ].join(" ")}
              >
                {date.getDate()}
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-[5px] p-2">
              {dayActivities.map((a) => (
                <ActivityPill
                  key={a.id}
                  activity={a}
                  onRemove={onRemove}
                  onToggleComplete={onToggleComplete}
                />
              ))}
              <button
                type="button"
                onClick={() => onAddClick(day)}
                className="mt-auto flex items-center justify-center gap-1 rounded-[8px] border-[.5px] border-dashed border-border2 px-2 py-[5px] text-[10px] text-text3 transition-colors duration-150 hover:border-violet hover:bg-violet-dim hover:text-violet [&_svg]:size-3"
              >
                <PlusIcon />
                add
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
