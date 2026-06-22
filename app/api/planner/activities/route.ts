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
      db
        .collection("planner_activities")
        .where("userId", "==", user.uid)
        .where("weekStart", "==", start)
        .orderBy("createdAt", "asc")
        .get(),
      db
        .collection("tasks_completed")
        .where("userId", "==", user.uid)
        .where("completedAt", ">=", start)
        .where("completedAt", "<", end)
        .get(),
    ]);

    const completedSections = new Set(
      taskSnap.docs.map((d) => d.data().section as string),
    );

    const activities: PlannedActivity[] = actSnap.docs.map((d) => {
      const a = d.data();
      return {
        id: d.id,
        section: a.section as Section,
        dayOfWeek: a.dayOfWeek as DayOfWeek,
        weekStart: a.weekStart as string,
        completed: completedSections.has(a.section as string),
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
