import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase/admin";
import { getUser } from "@/lib/firebase/auth";

// DELETE /api/planner/activities/[id]
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const ref = adminDb().collection("planner_activities").doc(id);
    const snap = await ref.get();
    // Treat "not yours" the same as "not found" so ownership isn't leaked.
    if (!snap.exists || snap.data()?.userId !== user.uid) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    await ref.delete();
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not delete activity";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
