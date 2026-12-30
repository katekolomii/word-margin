import { getProfile } from "@/lib/profile";
import { normalizeLevel } from "@/lib/data/topics";
import { getVocabWords, savedWordMap } from "@/lib/vocab";
import ListeningView from "./ListeningView";

export const metadata = { title: "Listening" };

export default async function ListeningPage() {
  const [profile, vocab] = await Promise.all([getProfile(), getVocabWords()]);
  return <ListeningView userLevel={normalizeLevel(profile.level)} savedWords={savedWordMap(vocab.words)} />;
}
