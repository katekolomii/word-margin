import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { getUser } from "@/lib/firebase/auth";
import { getMonday, toISODate } from "@/lib/planner";

// GET /api/planner/notes?weekStart=<iso>
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const weekStartParam = searchParams.get("weekStart");
  if (!weekStartParam) {
    return NextResponse.json({ error: "weekStart is required" }, { status: 400 });
  }

  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const weekStart = toISODate(getMonday(new Date(weekStartParam)));

  try {
    const snap = await adminDb()
      .collection("planner_weeks")
      .doc(`${user.uid}_${weekStart}`)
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
  if (typeof weekStart !== "string" || typeof notes !== "string") {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  const weekStartDate = toISODate(getMonday(new Date(weekStart)));

  try {
    await adminDb()
      .collection("planner_weeks")
      .doc(`${user.uid}_${weekStartDate}`)
      .set(
        {
          userId: user.uid,
          weekStart: weekStartDate,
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
