"use client";

import { useEffect, useRef, useState } from "react";
import { addWord, markWordReviewing } from "@/app/(app)/_actions/vocab";
import { recordSkillCompletion } from "@/app/(app)/_actions/planner";
import { recordSession } from "@/app/(app)/_actions/progress";
import { usePageTurn } from "@/components/ui/PageTurn";
import type { Level } from "@/lib/data/topics";
import {
  askTutor,
  lookupWord,
  type QuizQuestion,
  type TutorMessage,
  type WordSelection,
} from "@/lib/skills/ai";
import type { SavedWordMap, VocabStatus } from "@/lib/vocab";
import { normalizePos } from "@/lib/vocab-format";
import type { WordAt } from "./LookupText";

export const ADD = 0;
export const STUDY = 1;
export const QUIZ = 2;
export const TUTOR = 3;

type Session = { text: string; level: Level; startedAt: number };

/** The tutor's first message. It praises only a good score. */
function introduction(score: number, total: number): string {
  const result = `You answered ${score} of ${total} questions correctly.`;
  return score / total >= 0.8
    ? `Good work. ${result} Ask me anything about the text.`
    : `${result} We can look at the questions you missed, or at any word or sentence.`;
}

/**
 * What Reading and Listening share: the four steps (add, study, quiz, tutor),
 * word notes, quiz answers and the conversation with the tutor.
 */
export function useStudy(skill: "reading" | "listening", savedWords: SavedWordMap) {
  const [session, setSession] = useState<Session | null>(null);
  const [step, setStep] = useState(ADD);
  const [quizOpened, setQuizOpened] = useState(false);
  const { turning, turn, onTurned } = usePageTurn();

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [openQuestion, setOpenQuestion] = useState(0);

  const [sel, setSel] = useState<WordSelection | null>(null);
  const [selAt, setSelAt] = useState<WordAt | null>(null);
  const [lastWord, setLastWord] = useState<string | undefined>();
  // Words saved or moved on during this visit. They win over `savedWords`.
  const [changed, setChanged] = useState<Record<string, { id?: string; status: VocabStatus }>>({});
  // Words saved from this text, in order.
  const [saved, setSaved] = useState<string[]>([]);
  const [wordError, setWordError] = useState<string | null>(null);

  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [thinking, setThinking] = useState(false);
  const [tutorError, setTutorError] = useState<string | null>(null);

  const total = questions.length;
  const score = questions.filter((q, i) => answers[i] === q.correct).length;
  const finished = total > 0 && Object.keys(answers).length >= total;
  const reached = !session ? ADD : finished ? TUTOR : quizOpened ? QUIZ : STUDY;
  const conversation: TutorMessage[] =
    messages.length > 0 ? messages : finished ? [{ role: "tutor", text: introduction(score, total) }] : [];

  // Once per text: count the time, and tick off a task planned for this week.
  const recorded = useRef<Session | null>(null);
  useEffect(() => {
    if (!finished || !session || recorded.current === session) return;
    recorded.current = session;
    void recordSession(skill, (Date.now() - session.startedAt) / 60000);
    void recordSkillCompletion(skill);
  }, [finished, session, skill]);

  // A step opens at the top of the page, with the focus on its title.
  const shownStep = useRef(ADD);
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    window.scrollTo({ top: 0, behavior: "instant" });
    document.querySelector<HTMLElement>(`[data-step-title="${step}"]`)?.focus({ preventScroll: true });
  }, [step]);

  function closeNote() {
    setSel(null);
    setSelAt(null);
    setWordError(null);
  }

  function go(next: number) {
    if (next > reached && !(next === QUIZ && session)) return;
    if (next === QUIZ) setQuizOpened(true);
    closeNote();
    setStep(next);
  }

  /** Opens a new text, turning the page to it. */
  function start(text: string, level: Level, quiz: QuizQuestion[]) {
    setSession({ text, level, startedAt: Date.now() });
    setQuestions(quiz);
    setAnswers({});
    setOpenQuestion(0);
    setQuizOpened(false);
    closeNote();
    setLastWord(undefined);
    setSaved([]);
    setMessages([]);
    setTutorError(null);
    turn();
    setStep(STUDY);
  }

  const wordOf = (word: string) => changed[word.toLowerCase()] ?? savedWords[word.toLowerCase()];
  const stageOf = (word: string): VocabStatus | null => wordOf(word)?.status ?? null;
  const setWord = (word: string, value: { id?: string; status: VocabStatus } | null) =>
    setChanged((all) => {
      const next = { ...all };
      if (value) next[word.toLowerCase()] = value;
      else delete next[word.toLowerCase()];
      return next;
    });

  async function lookUp(word: string, sentence: string) {
    setSel({ word, sentence, loading: true, data: null });
    // The dictionary takes plain letters: "café" → "cafe", "don’t" → "don't".
    const plain = word.normalize("NFD").replace(/\p{M}/gu, "").replace(/’/g, "'");
    const res = await lookupWord(plain, sentence);
    setSel((s) =>
      s && s.loading && s.word === word && s.sentence === sentence
        ? { ...s, loading: false, ...(res.ok ? { data: res.data } : { error: res.error }) }
        : s,
    );
  }

  function openWord(word: string, at: WordAt, sentence: string) {
    setSelAt(at);
    setWordError(null);
    setLastWord(word);
    void lookUp(word, sentence);
  }

  async function saveWord() {
    if (!sel?.data || stageOf(sel.word)) return;
    const { word, data } = sel;
    setWordError(null);
    setWord(word, { status: "new" });
    setSaved((all) => [...all, word]);
    const res: Awaited<ReturnType<typeof addWord>> = await addWord({
      word,
      pos: normalizePos(data.pos),
      definition: data.definition,
      phonetic: data.phonetic,
      example: data.example,
      status: "new",
    }).catch(() => ({ ok: false }));
    if (res.ok) {
      setWord(word, { id: res.id, status: "new" });
      return;
    }
    setWord(word, null);
    setSaved((all) => all.filter((w) => w !== word));
    setWordError(res.error ?? "Could not save word.");
  }

  async function markReviewing() {
    const entry = sel && wordOf(sel.word);
    if (!sel || !entry?.id || entry.status !== "new") return;
    const { word } = sel;
    setWordError(null);
    setWord(word, { ...entry, status: "reviewing" });
    const res: Awaited<ReturnType<typeof markWordReviewing>> = await markWordReviewing(entry.id).catch(
      () => ({ ok: false }),
    );
    setWord(word, { ...entry, status: res.ok ? (res.status ?? "reviewing") : "new" });
    if (!res.ok) setWordError(res.error ?? "Could not update word.");
  }

  async function requestTutor(history: TutorMessage[], question: string) {
    if (!session) return;
    setTutorError(null);
    setThinking(true);
    const reply = await askTutor(session.text, history, question, session.level);
    setThinking(false);
    if (!reply.ok) {
      setTutorError(reply.error);
      return;
    }
    // Skip the reply if a new text replaced this conversation meanwhile.
    setMessages((m) => (m === history ? [...m, { role: "tutor", text: reply.data }] : m));
  }

  function sendToTutor(text: string) {
    const next: TutorMessage[] = [...conversation, { role: "user", text }];
    setMessages(next);
    void requestTutor(next, text);
  }

  const last = messages.at(-1);

  return {
    session,
    step,
    reached,
    go,
    start,
    turning,
    onTurned,
    quiz: {
      questions,
      answers,
      score,
      finished,
      open: openQuestion,
      setOpen: setOpenQuestion,
      onAnswer: (question: number, option: number) => setAnswers((a) => ({ ...a, [question]: option })),
    },
    words: {
      sel,
      selAt,
      saved,
      lastWord,
      error: wordError,
      stageOf,
      /** False while a word is still being saved. */
      canReview: !!sel && !!wordOf(sel.word)?.id,
      isNew: (word: string) => saved.some((w) => w.toLowerCase() === word.toLowerCase()),
      open: openWord,
      close: closeNote,
      retry: () => sel && void lookUp(sel.word, sel.sentence),
      save: () => void saveWord(),
      markReviewing: () => void markReviewing(),
    },
    tutor: {
      messages: conversation,
      thinking,
      error: last?.role === "user" ? tutorError : null,
      onSend: sendToTutor,
      onRetry: () => last?.role === "user" && void requestTutor(messages, last.text),
    },
  };
}

export type StudyState = ReturnType<typeof useStudy>;
