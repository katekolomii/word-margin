import { getVocabWords } from "@/lib/vocab";
import VocabBrowser from "./VocabBrowser";

/**
 * Server component: loads the user's saved vocabulary from Firestore (empty for
 * new users, or when signed out / not configured) and hands it to the filter UI.
 */
export default async function VocabSection({
  variant = "section",
}: {
  variant?: "section" | "page";
}) {
  const { words, total, source } = await getVocabWords();
  return <VocabBrowser words={words} total={total} source={source} variant={variant} />;
}
