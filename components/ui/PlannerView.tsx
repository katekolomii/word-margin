"use client";

import { useState } from "react";
import {
  addWeeks,
  fromISODate,
  getMonday,
  formatWeekRange,
  type DayOfWeek,
  type PlannedActivity,
  type Section,
  type ViewMode,
  type WeeklyTarget,
} from "@/lib/planner";
import PlannerHeader from "./PlannerHeader";
import TargetsCard from "./TargetsCard";
import WeekGrid from "./WeekGrid";
import WeekNotes from "./WeekNotes";
import AddActivityModal from "./AddActivityModal";
import PlannerCalendar from "./PlannerCalendar";

export default function PlannerView({
  initialWeekStartISO,
  initialActivities,
  initialTargets,
  initialNotes,
}: {
  initialWeekStartISO: string;
  initialActivities: PlannedActivity[];
  initialTargets: WeeklyTarget[];
  initialNotes: string;
}) {
  const [view, setView] = useState<ViewMode>("week");
  const [weekStart, setWeekStart] = useState<Date>(() =>
    fromISODate(initialWeekStartISO),
  );
  const [today] = useState<Date>(() => new Date());
  const [activities, setActivities] =
    useState<PlannedActivity[]>(initialActivities);
  const [targets, setTargets] = useState<WeeklyTarget[]>(initialTargets);
  const [notes, setNotes] = useState<string>(initialNotes);

  const [modalDay, setModalDay] = useState<DayOfWeek | null>(null);
  const [selectedSections, setSelectedSections] = useState<Section[]>([]);
  const [adding, setAdding] = useState(false);
  const [weekLoading, setWeekLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const weekKey = weekStart.toISOString();

  async function loadWeek(ws: Date) {
    const iso = ws.toISOString();
    setError(null);
    setWeekLoading(true);
    try {
      const [aRes, tRes, nRes] = await Promise.all([
        fetch(`/api/planner/activities?weekStart=${encodeURIComponent(iso)}`),
        fetch(`/api/planner/targets?weekStart=${encodeURIComponent(iso)}`),
        fetch(`/api/planner/notes?weekStart=${encodeURIComponent(iso)}`),
      ]);
      if (!aRes.ok || !tRes.ok || !nRes.ok) {
        setError("Couldn't load this week. Please try again.");
        return;
      }
      const a = await aRes.json();
      const t = await tRes.json();
      const n = await nRes.json();
      setActivities(a.activities);
      setTargets(t.targets);
      setNotes(n.notes);
    } catch {
      setError("Couldn't load this week. Please try again.");
    } finally {
      setWeekLoading(false);
    }
  }

  function goto(ws: Date) {
    setWeekStart(ws);
    loadWeek(ws);
  }

  function openAdd(day: DayOfWeek) {
    setModalDay(day);
    setSelectedSections([]);
    setError(null);
  }

  function toggleSection(section: Section) {
    setSelectedSections((cur) =>
      cur.includes(section)
        ? cur.filter((s) => s !== section)
        : [...cur, section],
    );
  }

  async function confirmAdd() {
    if (selectedSections.length === 0 || modalDay === null) return;
    const day = modalDay;
    const sections = selectedSections;
    setAdding(true);
    setError(null);
    try {
      const results = await Promise.all(
        sections.map(async (section) => {
          const res = await fetch("/api/planner/activities", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              section,
              dayOfWeek: day,
              weekStart: weekStart.toISOString(),
            }),
          });
          return res;
        }),
      );

      // Add every activity that was created, even on partial failure.
      const added: PlannedActivity[] = [];
      for (const res of results) {
        if (res.ok) {
          const { activity } = await res.json();
          added.push(activity);
        }
      }
      if (added.length > 0) {
        setActivities((prev) => [...prev, ...added]);
      }

      if (results.some((res) => !res.ok)) {
        setError("Some activities couldn't be added. Please try again.");
      } else {
        setModalDay(null);
        setSelectedSections([]);
      }
    } catch {
      setError("Could not add activities.");
    }
    setAdding(false);
  }

  async function removeActivity(id: string) {
    const prev = activities;
    setActivities((a) => a.filter((x) => x.id !== id));
    try {
      const res = await fetch(`/api/planner/activities/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setActivities(prev);
        setError("Could not remove activity.");
      }
    } catch {
      setActivities(prev);
      setError("Could not remove activity.");
    }
  }

  async function toggleComplete(activity: PlannedActivity) {
    const next = !activity.completed;
    // Optimistically flip the activity + its section's completed count.
    setActivities((as) =>
      as.map((a) => (a.id === activity.id ? { ...a, completed: next } : a)),
    );
    setTargets((ts) =>
      ts.map((t) =>
        t.section === activity.section
          ? { ...t, completed: Math.max(0, t.completed + (next ? 1 : -1)) }
          : t,
      ),
    );
    try {
      const res = await fetch(
        `/api/planner/activities/${activity.id}/complete`,
        { method: next ? "POST" : "DELETE" },
      );
      if (!res.ok) throw new Error();
    } catch {
      // Revert on failure.
      setActivities((as) =>
        as.map((a) => (a.id === activity.id ? { ...a, completed: !next } : a)),
      );
      setTargets((ts) =>
        ts.map((t) =>
          t.section === activity.section
            ? { ...t, completed: Math.max(0, t.completed + (next ? -1 : 1)) }
            : t,
        ),
      );
      setError("Could not update task.");
    }
  }

  async function updateTarget(section: Section, target: number) {
    const prev = targets;
    setTargets((ts) =>
      ts.map((t) => (t.section === section ? { ...t, target } : t)),
    );
    try {
      const res = await fetch("/api/planner/targets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section, target }),
      });
      if (!res.ok) {
        setTargets(prev);
        setError("Could not update target.");
      }
    } catch {
      setTargets(prev);
      setError("Could not update target.");
    }
  }

  async function saveNotes(text: string) {
    setNotes(text);
    try {
      const res = await fetch("/api/planner/notes", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekStart: weekStart.toISOString(), notes: text }),
      });
      if (!res.ok) setError("Could not save notes.");
    } catch {
      setError("Could not save notes.");
    }
  }

  const total = activities.length;
  const done = activities.filter((a) => a.completed).length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  return (
    <main className="mx-auto w-full max-w-[1200px] px-6 py-9 md:px-11">
      <PlannerHeader
        weekStart={weekStart}
        view={view}
        onView={setView}
        onPrev={() => goto(addWeeks(weekStart, -1))}
        onNext={() => goto(addWeeks(weekStart, 1))}
        onToday={() => goto(getMonday(new Date()))}
      />
      <div className="mb-6 text-[12px] text-text3">
        Schedule activities and set targets. Tap a task&apos;s circle to mark it
        done — completed tasks feed your weekly progress on the home page.
      </div>

      {error && (
        <div className="mb-4 rounded-[10px] border-[.5px] border-rose-line bg-rose-dim px-3 py-2 text-[11px] text-rose">
          {error}
        </div>
      )}

      {view === "week" ? (
        <>
          <div className="mb-6 grid grid-cols-1 items-start gap-[18px] md:grid-cols-[1fr_280px]">
            <TargetsCard targets={targets} onUpdateTarget={updateTarget} />
            <div className="rounded-[16px] border-[.5px] border-border bg-bg2 px-5 py-[18px]">
              <div className="mb-1 flex items-center justify-between gap-2">
                <div className="font-serif text-[15px] text-text">This week</div>
                {weekLoading && (
                  <span className="whitespace-nowrap text-[10px] uppercase tracking-[.06em] text-text3">
                    Updating…
                  </span>
                )}
              </div>
              <div className="text-[11px] text-text3">
                {formatWeekRange(weekStart)}
              </div>
              <div className="mb-[6px] mt-3 flex items-center justify-between">
                <span className="text-[11px] text-text3">
                  Activities completed
                </span>
                <span className="text-[11px] text-text2">
                  {done}/{total}
                </span>
              </div>
              <div className="h-[5px] w-full overflow-hidden rounded-[3px] bg-bg4">
                <div
                  className="h-full rounded-[3px] bg-gradient-to-r from-violet to-rose transition-[width] duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          </div>

          <div
            className={[
              "transition-opacity duration-200",
              weekLoading ? "opacity-50" : "opacity-100",
            ].join(" ")}
          >
            <WeekGrid
              monday={weekStart}
              activities={activities}
              today={today}
              onAddClick={openAdd}
              onRemove={removeActivity}
              onToggleComplete={toggleComplete}
            />
          </div>

          <WeekNotes
            weekKey={weekKey}
            initialNotes={notes}
            onSave={saveNotes}
          />
          <div className="h-[60px]" />
        </>
      ) : (
        <PlannerCalendar activities={activities} monday={weekStart} />
      )}

      {modalDay !== null && (
        <AddActivityModal
          monday={weekStart}
          day={modalDay}
          selected={selectedSections}
          existing={activities
            .filter((a) => a.dayOfWeek === modalDay)
            .map((a) => a.section)}
          onToggle={toggleSection}
          onCancel={() => setModalDay(null)}
          onConfirm={confirmAdd}
          pending={adding}
        />
      )}
    </main>
  );
}
