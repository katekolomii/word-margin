import { getVocabWords } from "@/lib/vocab";
import FlashcardReview from "@/components/flashcards/FlashcardReview";

export const metadata = { title: "Review — LangSpace" };

export default async function ReviewPage() {
  const { words, source } = await getVocabWords();

  return (
    <main className="mx-auto w-full max-w-[640px] px-6 py-[40px] md:px-[48px]">
      <FlashcardReview words={words} source={source} />
    </main>
  );
}
