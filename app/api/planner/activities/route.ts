import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { getUser } from "@/lib/firebase/auth";
import {
  getMonday,
  isSection,
  toISODate,
  weekBounds,
  type DayOfWeek,
  type PlannedActivity,
  type Section,
} from "@/lib/planner";

// GET /api/planner/activities?weekStart=<iso>
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const weekStartParam = searchParams.get("weekStart");
  if (!weekStartParam) {
    return NextResponse.json({ error: "weekStart is required" }, { status: 400 });
  }

  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { start, end } = weekBounds(new Date(weekStartParam));

  try {
    const db = adminDb();
    const [actSnap, taskSnap] = await Promise.all([
      // No orderBy → avoids a composite index; we sort by createdAt in JS.
      db
        .collection("planner_activities")
        .where("userId", "==", user.uid)
        .where("weekStart", "==", start)
        .get(),
      // userId-only query (no composite index needed); filter the week in JS.
      db.collection("tasks_completed").where("userId", "==", user.uid).get(),
    ]);

    const completedIds = new Set<string>();
    for (const d of taskSnap.docs) {
      const t = d.data() as { activityId?: string; completedAt?: string };
      const dayKey = String(t.completedAt ?? "").slice(0, 10);
      if (dayKey < start || dayKey >= end) continue;
      if (t.activityId) completedIds.add(t.activityId);
    }

    const activities: PlannedActivity[] = actSnap.docs
      .sort((a, b) =>
        String(a.data().createdAt ?? "").localeCompare(
          String(b.data().createdAt ?? ""),
        ),
      )
      .map((d) => {
        const a = d.data();
        return {
          id: d.id,
          section: a.section as Section,
          dayOfWeek: a.dayOfWeek as DayOfWeek,
          weekStart: a.weekStart as string,
          completed: completedIds.has(d.id),
        };
      });

    return NextResponse.json({ activities });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not load activities";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/planner/activities  body: { section, dayOfWeek, weekStart }
export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { section?: unknown; dayOfWeek?: unknown; weekStart?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { section, dayOfWeek, weekStart } = body;
  if (!isSection(section)) {
    return NextResponse.json({ error: "Invalid section" }, { status: 400 });
  }
  if (
    typeof dayOfWeek !== "number" ||
    !Number.isInteger(dayOfWeek) ||
    dayOfWeek < 0 ||
    dayOfWeek > 6
  ) {
    return NextResponse.json({ error: "Invalid dayOfWeek" }, { status: 400 });
  }
  if (typeof weekStart !== "string") {
    return NextResponse.json({ error: "Invalid weekStart" }, { status: 400 });
  }

  const weekStartDate = toISODate(getMonday(new Date(weekStart)));

  try {
    const ref = await adminDb().collection("planner_activities").add({
      userId: user.uid,
      section,
      dayOfWeek,
      weekStart: weekStartDate,
      createdAt: new Date().toISOString(),
    });

    const activity: PlannedActivity = {
      id: ref.id,
      section,
      dayOfWeek: dayOfWeek as DayOfWeek,
      weekStart: weekStartDate,
      completed: false,
    };

    return NextResponse.json({ activity }, { status: 201 });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not create activity";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
