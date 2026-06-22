import { getMonday, toISODate } from "@/lib/planner";
import { loadPlannerWeek } from "@/lib/planner-server";
import PlannerView from "@/components/ui/PlannerView";

export const metadata = { title: "Planner — LangSpace" };

export default async function PlannerPage() {
  const monday = getMonday(new Date());
  const { activities, targets, notes } = await loadPlannerWeek(monday);

  return (
    <PlannerView
      initialWeekStartISO={toISODate(monday)}
      initialActivities={activities}
      initialTargets={targets}
      initialNotes={notes}
    />
  );
}
