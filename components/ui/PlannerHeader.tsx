"use client";

import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CalendarIcon,
  GridIcon,
} from "@/app/(app)/_components/icons";
import { formatWeekRange, type ViewMode } from "@/lib/planner";

export default function PlannerHeader({
  weekStart,
  view,
  onView,
  onPrev,
  onNext,
  onToday,
}: {
  weekStart: Date;
  view: ViewMode;
  onView: (v: ViewMode) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
}) {
  return (
    <div className="mb-2 flex items-start justify-between gap-4">
      <div>
        <div className="mb-1 text-[11px] uppercase tracking-[.12em] text-text3">
          Planner
        </div>
        <div className="font-serif font-semibold text-[28px] text-text">
          Plan your week.
        </div>
      </div>

      <div className="mt-2 flex items-center gap-[10px]">
        <div className="flex gap-[5px]">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous week"
            className="flex size-[30px] items-center justify-center rounded-[9px] border-[.5px] border-border2 bg-bg2 text-text2 transition-colors duration-150 hover:border-border [&_svg]:size-[15px]"
          >
            <ChevronLeftIcon />
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Next week"
            className="flex size-[30px] items-center justify-center rounded-[9px] border-[.5px] border-border2 bg-bg2 text-text2 transition-colors duration-150 hover:border-border [&_svg]:size-[15px]"
          >
            <ChevronRightIcon />
          </button>
        </div>

        <span className="whitespace-nowrap font-serif text-[14px] text-text">
          {formatWeekRange(weekStart)}
        </span>

        <button
          type="button"
          onClick={onToday}
          className="flex items-center gap-[6px] rounded-[10px] border-[.5px] border-border bg-bg2 px-[14px] py-[7px] text-[11px] text-text2 transition-colors duration-150 hover:border-violet hover:text-violet [&_svg]:size-[14px]"
        >
          <CalendarIcon />
          Today
        </button>

        <div className="flex gap-[2px] rounded-[10px] border-[.5px] border-border bg-bg2 p-[3px]">
          <button
            type="button"
            onClick={() => onView("week")}
            className={[
              "flex items-center gap-[5px] rounded-[8px] px-[14px] py-[6px] text-[11px] transition-colors duration-150 [&_svg]:size-[14px]",
              view === "week" ? "bg-violet text-white" : "text-text2",
            ].join(" ")}
          >
            <GridIcon />
            Week
          </button>
          <button
            type="button"
            onClick={() => onView("month")}
            className={[
              "flex items-center gap-[5px] rounded-[8px] px-[14px] py-[6px] text-[11px] transition-colors duration-150 [&_svg]:size-[14px]",
              view === "month" ? "bg-violet text-white" : "text-text2",
            ].join(" ")}
          >
            <CalendarIcon />
            Month
          </button>
        </div>
      </div>
    </div>
  );
}
