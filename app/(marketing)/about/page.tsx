import type { Metadata } from "next";
import Link from "next/link";
import { BlankNotebook } from "@/components/ui/BlankNotebook";
import { Logo } from "@/components/ui/Logo";
import { APP_NAME } from "@/lib/brand";
import { AnnotatedPage, FixMistake, KeepWord, PageCard, PenLine, PickMaterial } from "./Demos";
import s from "./about.module.css";

export const metadata: Metadata = {
  title: "About us",
  description: `${APP_NAME} helps you learn a language by reading, listening, writing and speaking, and keeps every word you meet.`,
};

/** A question without an answer yet stays off the page. */
const QUESTIONS: { question: string; answer: string | null }[] = [
  {
    question: `Who is ${APP_NAME} for?`,
    answer:
      "Anyone learning a language who wants to practice reading, listening, writing and speaking in one place.",
  },
  {
    question: "Does it use AI?",
    answer:
      "Yes. AI explains words, writes questions and checks your grammar. It can make mistakes, so check anything that looks strange.",
  },
  // The price, or whether it is free while it is being tested.
  { question: "How much does it cost?", answer: null },
  // What is stored, for how long, which AI service receives it, and how to delete it.
  { question: "What happens to my writing and recordings?", answer: null },
];

export default function AboutPage() {
  return (
    <div className={s.page}>
      <header className={`${s.band} ${s.head}`}>
        <div className={s.in}>
          <div className={s.top}>
            <Link href="/" className="rounded-sm">
              <Logo />
            </Link>
            <nav aria-label="Main">
              <Link href="/login" className={s.button}>
                Log in
              </Link>
            </nav>
          </div>
          <h1>About us</h1>
          <p className={s.intro}>Learn a language, and keep the words you meet.</p>
          <AnnotatedPage />
        </div>
      </header>

      <main>
        <section className={s.band} aria-labelledby="benefits-title">
          <div className={s.in}>
            <h2 id="benefits-title">What it helps you do</h2>
            <div className={s.gains}>
              <div>
                <h3>Remember words</h3>
                <p>Tap a word to keep it for later.</p>
                <KeepWord />
              </div>
              <div>
                <h3>Understand mistakes</h3>
                <p>See what to change and why.</p>
                <FixMistake />
              </div>
              <div>
                <h3>Choose what you enjoy</h3>
                <p>Bring your own text or audio.</p>
                <PickMaterial />
              </div>
            </div>
          </div>
        </section>

        <section className={`${s.band} ${s.blush}`} aria-labelledby="how-title">
          <div className={s.in}>
            <h2 id="how-title">How a word becomes yours</h2>
            <div className={s.try}>
              <PenLine />
              <PageCard />
            </div>
          </div>
        </section>

        <section className={s.band} id="questions" aria-labelledby="questions-title">
          <div className={`${s.in} ${s.faq}`}>
            <h2 id="questions-title">Questions</h2>
            <div>
              {QUESTIONS.filter((q) => q.answer).map(({ question, answer }) => (
                <details key={question}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className={`${s.band} ${s.blush}`} aria-labelledby="start-title">
          <div className={`${s.in} ${s.start}`}>
            <BlankNotebook />
            <div>
              <h2 id="start-title">Your notebook is still empty</h2>
              <p className={s.intro}>Tap a word while you read, and it will appear here.</p>
              <Link href="/reading" className={s.button}>
                Choose something to read
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className={`${s.band} ${s.foot}`}>
        <div className={`${s.in} ${s.footRow}`}>
          <Link href="/" className="rounded-sm">
            <Logo />
          </Link>
          <nav aria-label="Footer">
            <a href="#questions">Questions</a>
            <Link href="/login">Log in</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
