import { getVocabWords } from "@/lib/vocab";
import VocabBrowser from "./VocabBrowser";

/**
 * Server component: loads saved vocabulary (from Firestore, or the seed fallback
 * until the backend is configured) and hands it to the client filter UI.
 */
export default async function VocabSection({
  variant = "section",
}: {
  variant?: "section" | "page";
}) {
  const { words, total, source } = await getVocabWords();
  return <VocabBrowser words={words} total={total} source={source} variant={variant} />;
}
