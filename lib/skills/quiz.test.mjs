import assert from "node:assert/strict";
import { test } from "node:test";
import { answerIndex, parseQuiz } from "./quiz.ts";

const choices = ["In the forest", "By the sea.", "At school", "It's at home"];
const item = (over = {}) => ({ question: "Where?", choices, answer: "At school", question_type: "place", explanation: "The text says…", ...over });
const parse = (...items) => parseQuiz(JSON.stringify(items), "B1", 5);

test("matches an exact answer", () => assert.equal(answerIndex(choices, "At school"), 2));

test("matches answers that differ only in case, spacing, quotes, labels or end punctuation", () => {
  for (const [answer, index] of [
    ["at  school.", 2],
    ["By the sea", 1],
    ["“In the forest”", 0],
    ["It’s at home", 3],
    ["C) At school", 2],
    ["C", 2],
    ["(b)".toUpperCase(), 1],
  ]) {
    assert.equal(answerIndex(choices, answer), index, answer);
  }
});

test("does not guess", () => {
  for (const answer of ["At the school", "school", "Nowhere", "", "E", "a"]) {
    assert.equal(answerIndex(choices, answer), -1, answer);
  }
  assert.equal(answerIndex(["Yes!", "Yes?", "No", "Maybe"], "yes"), -1);
});

test("an exact match wins when choices are nearly the same", () => {
  assert.equal(answerIndex(["Yes!", "Yes?", "No", "Maybe"], "Yes?"), 1);
});

test("drops a question whose answer matches no choice, and keeps the rest", () => {
  const quiz = parse(item({ answer: "On the moon" }), item({ answer: "at school." }));
  assert.equal(quiz.kind, "questions");
  assert.equal(quiz.questions.length, 1);
  assert.equal(quiz.questions[0].correct, 2);
});

test("drops malformed questions", () => {
  const bad = [
    null,
    "text",
    item({ question: " " }),
    item({ answer: 2 }),
    item({ choices: choices.slice(0, 3) }),
    item({ choices: ["At school", "At school", "a", "b"] }),
    item({ choices: ["At school", "a", "b", 4] }),
  ];
  assert.equal(parse(...bad).kind, "malformed");
});

test("limits the number of questions", () => {
  assert.equal(parse(...Array(8).fill(item())).questions.length, 5);
});

test("tells unreadable text from a broken reply, and accepts a code fence", () => {
  assert.equal(parseQuiz('{"error":"unreadable"}', "B1", 5).kind, "unreadable");
  assert.equal(parseQuiz('[{"question":"Wh', "B1", 5).kind, "malformed");
  assert.equal(parseQuiz("[]", "B1", 5).kind, "malformed");
  assert.equal(parseQuiz("```json\n" + JSON.stringify([item()]) + "\n```", "B1", 5).kind, "questions");
});
