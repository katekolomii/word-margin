import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { getUser } from "@/lib/firebase/auth";

/**
 * Mark / unmark a planned activity as completed. Completion is stored as a
 * `tasks_completed` doc keyed by the activity id (so it's idempotent and easy
 * to toggle). This is what drives both the planner's completion state and the
 * home dashboard's weekly bars.
 */

// POST /api/planner/activities/[id]/complete  → mark done
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = adminDb();
    const snap = await db.collection("planner_activities").doc(id).get();
    // Treat "not yours" the same as "not found" so ownership isn't leaked.
    if (!snap.exists || snap.data()?.userId !== user.uid) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const { section, weekStart } = snap.data() as {
      section: string;
      weekStart: string;
    };

    await db.collection("tasks_completed").doc(id).set({
      userId: user.uid,
      activityId: id,
      section,
      weekStart,
      completedAt: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not mark complete";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// DELETE /api/planner/activities/[id]/complete  → mark not done
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const db = adminDb();
    const ref = db.collection("tasks_completed").doc(id);
    const snap = await ref.get();
    if (snap.exists && snap.data()?.userId === user.uid) {
      await ref.delete();
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not update";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
