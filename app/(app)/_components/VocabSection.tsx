import { getVocabCategories, getVocabWords } from "@/lib/vocab";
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
  const [{ words, total, source }, categories] = await Promise.all([
    getVocabWords(),
    getVocabCategories(),
  ]);
  return (
    <VocabBrowser
      words={words}
      total={total}
      source={source}
      categories={categories}
      variant={variant}
    />
  );
}
