import FlashcardReview from "@/components/flashcards/FlashcardReview";
import { PageHeader, PageShell } from "@/components/ui/PageHeader";
import { getVocabWords } from "@/lib/vocab";

export const metadata = { title: "Review" };

export default async function ReviewPage() {
  const { words, source } = await getVocabWords();

  return (
    <PageShell>
      <div className="mx-auto max-w-[680px]">
        <PageHeader title="Review" />
        <FlashcardReview words={words} source={source} />
      </div>
    </PageShell>
  );
}
