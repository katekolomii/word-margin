import { getProfile } from "@/lib/profile";
import { normalizeLevel } from "@/lib/data/topics";
import { getVocabWords, savedWordMap } from "@/lib/vocab";
import ReadingView from "./ReadingView";

export const metadata = { title: "Reading" };

export default async function ReadingPage() {
  const [profile, vocab] = await Promise.all([getProfile(), getVocabWords()]);
  return <ReadingView userLevel={normalizeLevel(profile.level)} savedWords={savedWordMap(vocab.words)} />;
}
