import { getProfile } from "@/lib/profile";
import { normalizeLevel } from "@/lib/data/topics";
import WritingView from "./WritingView";

export const metadata = { title: "Writing — LangSpace" };

export default async function WritingPage() {
  const profile = await getProfile();
  return <WritingView userLevel={normalizeLevel(profile.level)} />;
}
