import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { getUser } from "@/lib/firebase/auth";
import { parseWeekStart } from "@/lib/planner";

// GET /api/planner/notes?weekStart=<YYYY-MM-DD, a Monday>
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

  try {
    const snap = await adminDb()
      .collection("planner_weeks")
      .doc(`${user.uid}_${week.start}`)
      .get();

    return NextResponse.json({ notes: snap.data()?.notes ?? "" });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not load notes";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// PATCH /api/planner/notes  body: { weekStart, notes }
export async function PATCH(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { weekStart?: unknown; notes?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { weekStart, notes } = body;
  if (typeof notes !== "string") {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const week = parseWeekStart(weekStart);
  if (!week) {
    return NextResponse.json(
      { error: "weekStart must be a Monday in YYYY-MM-DD format" },
      { status: 400 },
    );
  }

  try {
    await adminDb()
      .collection("planner_weeks")
      .doc(`${user.uid}_${week.start}`)
      .set(
        {
          userId: user.uid,
          weekStart: week.start,
          notes,
          updatedAt: new Date().toISOString(),
        },
        { merge: true },
      );

    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not save notes";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
