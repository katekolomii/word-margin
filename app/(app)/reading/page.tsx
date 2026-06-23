import { getProfile } from "@/lib/profile";
import { normalizeLevel } from "@/lib/data/topics";
import ReadingView from "./ReadingView";

export const metadata = { title: "Reading — LangSpace" };

export default async function ReadingPage() {
  const profile = await getProfile();
  return <ReadingView userLevel={normalizeLevel(profile.level)} />;
}
