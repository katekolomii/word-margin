import assert from "node:assert/strict";
import { test } from "node:test";
import { afterAnswer } from "./stage.ts";

const word = (status = "new", gotItCount = 0, gotItDay = null) => ({ status, gotItCount, gotItDay });
/** Plays answers in order, each written as [day, right?]. */
const play = (start, ...answers) => answers.reduce((w, [day, gotIt]) => afterAnswer(w, gotIt, `2027-01-0${day}`), start);

test("a right answer moves a new word to reviewing, never straight to mastered", () => {
  assert.deepEqual(play(word(), [1, true]), word("reviewing", 1, "2027-01-01"));
});

test("three right answers on three different days make a word mastered", () => {
  assert.equal(play(word(), [1, true], [2, true]).status, "reviewing");
  assert.deepEqual(play(word(), [1, true], [2, true], [3, true]), word("mastered", 3, "2027-01-03"));
});

test("the days don't have to follow each other", () => {
  assert.equal(play(word(), [1, true], [4, true], [9, true]).status, "mastered");
});

test("several right answers on one day count once", () => {
  assert.deepEqual(play(word(), [1, true], [1, true], [1, true], [1, true]), word("reviewing", 1, "2027-01-01"));
  assert.equal(play(word(), [1, true], [2, true], [2, true]).status, "reviewing");
});

test("a wrong answer sets the count back to 0", () => {
  assert.deepEqual(play(word(), [1, true], [2, true], [3, false]), word("reviewing"));
  assert.equal(play(word(), [1, true], [2, true], [3, false], [4, true], [5, true]).status, "reviewing");
  assert.equal(play(word(), [1, true], [2, true], [3, false], [4, true], [5, true], [6, true]).status, "mastered");
});

test("after a wrong answer, a word still needs three different days", () => {
  assert.equal(play(word(), [1, true], [1, false], [1, true], [2, true]).status, "reviewing");
  assert.equal(play(word(), [1, true], [1, false], [1, true], [2, true], [3, true]).status, "mastered");
});

test("a mastered word stays mastered until a wrong answer", () => {
  const old = word("mastered");
  assert.deepEqual(play(old, [1, true], [2, true]), old);
  assert.deepEqual(play(old, [1, true], [2, false]), word("reviewing"));
  assert.equal(play(old, [1, false], [2, true]).status, "reviewing");
});

test("a word that was already reviewing, with nothing counted, needs three days too", () => {
  assert.equal(play(word("reviewing"), [1, true], [2, true]).status, "reviewing");
  assert.equal(play(word("reviewing"), [1, true], [2, true], [3, true]).status, "mastered");
});

test("a new word answered wrong goes to reviewing", () => {
  assert.deepEqual(play(word(), [1, false]), word("reviewing"));
});
