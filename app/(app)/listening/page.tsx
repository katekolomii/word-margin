import { getProfile } from "@/lib/profile";
import { normalizeLevel } from "@/lib/data/topics";
import ListeningView from "./ListeningView";

export const metadata = { title: "Listening — LangSpace" };

export default async function ListeningPage() {
  const profile = await getProfile();
  return <ListeningView userLevel={normalizeLevel(profile.level)} />;
}
