import VocabSection from "../_components/VocabSection";

export const metadata = { title: "Vocabulary — LangSpace" };

export default function WordsPage() {
  return (
    <main className="mx-auto w-full max-w-[900px] px-6 py-[40px] md:px-[48px]">
      <VocabSection variant="page" />
    </main>
  );
}
