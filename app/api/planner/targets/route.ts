import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { getUser } from "@/lib/firebase/auth";
import {
  SECTIONS,
  isSection,
  parseWeekStart,
  type WeeklyTarget,
} from "@/lib/planner";

// GET /api/planner/targets?weekStart=<YYYY-MM-DD, a Monday>
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const week = parseWeekStart(searchParams.get("weekStart"));
  if (!week) {
    return NextResponse.json(
      { error: "weekStart must be a Monday in YYYY-MM-DD format" },
      { status: 400 },
    );
  }

  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { start, end } = week;

  try {
    const db = adminDb();
    const [targetSnap, taskSnap] = await Promise.all([
      db.collection("planner_targets").where("userId", "==", user.uid).get(),
      // userId-only query (no composite index needed); filter the week in JS.
      db.collection("tasks_completed").where("userId", "==", user.uid).get(),
    ]);

    const targetMap = new Map<string, number>(
      targetSnap.docs.map((d) => [
        d.data().section as string,
        d.data().target as number,
      ]),
    );
    const completedCounts = new Map<string, number>();
    for (const d of taskSnap.docs) {
      const t = d.data() as { section?: string; completedAt?: string };
      const dayKey = String(t.completedAt ?? "").slice(0, 10);
      if (dayKey < start || dayKey >= end) continue;
      const section = String(t.section ?? "");
      completedCounts.set(section, (completedCounts.get(section) ?? 0) + 1);
    }

    const targets: WeeklyTarget[] = SECTIONS.map((section) => ({
      section,
      target: targetMap.get(section) ?? 3,
      completed: completedCounts.get(section) ?? 0,
    }));

    return NextResponse.json({ targets });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not load targets";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// PATCH /api/planner/targets  body: { section, target }
export async function PATCH(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { section?: unknown; target?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { section, target } = body;
  if (!isSection(section)) {
    return NextResponse.json({ error: "Invalid section" }, { status: 400 });
  }
  if (
    typeof target !== "number" ||
    !Number.isInteger(target) ||
    target < 0 ||
    target > 99
  ) {
    return NextResponse.json({ error: "Invalid target" }, { status: 400 });
  }

  try {
    // Composite key (uid + section) keeps one target row per user per section.
    await adminDb()
      .collection("planner_targets")
      .doc(`${user.uid}_${section}`)
      .set({ userId: user.uid, section, target }, { merge: true });

    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not update target";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
