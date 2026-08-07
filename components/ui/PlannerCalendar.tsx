"use client";

import { useEffect, useState } from "react";
import {
  addDays,
  fromISODate,
  getDayDate,
  getMonday,
  sectionColors,
  sectionLabel,
  toISODate,
  type PlannedActivity,
} from "@/lib/planner";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@/app/(app)/_components/icons";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function firstOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export default function PlannerCalendar({
  activities,
  monday,
}: {
  activities: PlannedActivity[];
  monday: Date;
}) {
  const anchor = firstOfMonth(monday);
  const [cursor, setCursor] = useState<Date>(() => anchor);
  const [prevMonday, setPrevMonday] = useState(monday);
  const [monthActivities, setMonthActivities] =
    useState<PlannedActivity[]>(activities);
  const [error, setError] = useState<string | null>(null);
  const [today] = useState<Date>(() => new Date());

  if (monday.getTime() !== prevMonday.getTime()) {
    setPrevMonday(monday);
    setCursor(anchor);
  }

  useEffect(() => {
    let cancelled = false;

    async function loadMonth() {
      const gridStart = getMonday(
        new Date(cursor.getFullYear(), cursor.getMonth(), 1),
      );
      const mondays = Array.from({ length: 6 }, (_, i) =>
        addDays(gridStart, i * 7),
      );
      setError(null);
      try {
        const responses = await Promise.all(
          mondays.map((m) =>
            fetch(
              `/api/planner/activities?weekStart=${encodeURIComponent(m.toISOString())}`,
            ),
          ),
        );
        if (responses.some((r) => !r.ok)) {
          if (!cancelled) setError("Couldn't load the month.");
          return;
        }
        const data = await Promise.all(responses.map((r) => r.json()));
        if (!cancelled) {
          setMonthActivities(
            data.flatMap((d) => d.activities as PlannedActivity[]),
          );
        }
      } catch {
        if (!cancelled) setError("Couldn't load the month.");
      }
    }

    loadMonth();
    return () => {
      cancelled = true;
    };
  }, [cursor]);

  // Index activities by calendar date.
  const byDate = new Map<string, PlannedActivity[]>();
  for (const a of monthActivities) {
    const key = toISODate(getDayDate(fromISODate(a.weekStart), a.dayOfWeek));
    const list = byDate.get(key);
    if (list) list.push(a);
    else byDate.set(key, [a]);
  }

  const gridStart = getMonday(
    new Date(cursor.getFullYear(), cursor.getMonth(), 1),
  );
  const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(cursor);
  const todayISO = toISODate(today);

  return (
    <div className="overflow-hidden rounded-[16px] border-[.5px] border-border bg-bg2">
      <div className="flex items-center justify-between border-b-[.5px] border-border2 px-5 py-4">
        <div className="font-serif text-[20px] text-text">{monthLabel}</div>
        <div className="flex gap-[5px]">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() =>
              setCursor((c) => new Date(c.getFullYear(), c.getMonth() - 1, 1))
            }
            className="flex size-[30px] items-center justify-center rounded-[9px] border-[.5px] border-border2 bg-bg2 text-text2 transition-colors duration-150 hover:border-border [&_svg]:size-[15px]"
          >
            <ChevronLeftIcon />
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() =>
              setCursor((c) => new Date(c.getFullYear(), c.getMonth() + 1, 1))
            }
            className="flex size-[30px] items-center justify-center rounded-[9px] border-[.5px] border-border2 bg-bg2 text-text2 transition-colors duration-150 hover:border-border [&_svg]:size-[15px]"
          >
            <ChevronRightIcon />
          </button>
        </div>
      </div>

      {error && (
        <div className="border-b-[.5px] border-rose-line bg-rose-dim px-5 py-2 text-[11px] text-rose">
          {error}
        </div>
      )}

      <div className="grid grid-cols-7 border-b-[.5px] border-border2">
        {WEEKDAYS.map((d) => (
          <div
            key={d}
            className="px-3 py-2 text-[10px] font-bold uppercase tracking-[.07em] text-text3"
          >
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {cells.map((date, i) => {
          const key = toISODate(date);
          const events = byDate.get(key) ?? [];
          const isOtherMonth = date.getMonth() !== cursor.getMonth();
          const isToday = key === todayISO;

          return (
            <div
              key={i}
              className={[
                "min-h-[104px] border-b-[.5px] border-r-[.5px] border-border2 p-[6px]",
                i % 7 === 6 ? "border-r-0" : "",
                isOtherMonth ? "bg-bg3" : "",
              ].join(" ")}
              style={isToday ? { background: "rgba(138,90,74,.04)" } : undefined}
            >
              <div className="mb-1 flex justify-end">
                <span
                  className={[
                    "flex size-[22px] items-center justify-center rounded-full text-[12px]",
                    isToday
                      ? "bg-violet font-bold text-white"
                      : isOtherMonth
                        ? "text-text3"
                        : "text-text2",
                  ].join(" ")}
                >
                  {date.getDate()}
                </span>
              </div>
              <div className="flex flex-col gap-[3px]">
                {events.slice(0, 3).map((a) => {
                  const colors = sectionColors[a.section];
                  return (
                    <div
                      key={a.id}
                      className="truncate rounded-[5px] px-[5px] py-[2px] text-[10px]"
                      style={{
                        background: colors.pillBg,
                        color: colors.fg,
                        opacity: a.completed ? 0.6 : undefined,
                      }}
                    >
                      <span className={a.completed ? "line-through" : ""}>
                        {a.completed ? "✓ " : ""}
                        {sectionLabel(a.section)}
                      </span>
                    </div>
                  );
                })}
                {events.length > 3 && (
                  <div className="px-[5px] text-[9px] text-text3">
                    +{events.length - 3} more
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
