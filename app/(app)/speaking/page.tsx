import { getProfile } from "@/lib/profile";
import { normalizeLevel } from "@/lib/data/topics";
import SpeakingView from "./SpeakingView";

export const metadata = { title: "Speaking — LangSpace" };

export default async function SpeakingPage() {
  const profile = await getProfile();
  return <SpeakingView userLevel={normalizeLevel(profile.level)} />;
}
