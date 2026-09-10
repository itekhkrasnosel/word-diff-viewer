import test from "node:test";
import assert from "node:assert/strict";

import {
  clipContext,
  countChanges,
  diffTokens,
  formatDiff,
  joinTokens,
  tokenize,
} from "../src/diff.ts";

test("tokenize splits words and punctuation", () => {
  assert.deepEqual(tokenize("Hi, there!"), ["Hi", ",", "there", "!"]);
});

test("tokenize returns an empty array for blank input", () => {
  assert.deepEqual(tokenize("   \n\t"), []);
});

test("joinTokens keeps punctuation attached", () => {
  assert.equal(joinTokens(["wait", ",", "then", "go", "!"]), "wait, then go!");
});

test("joinTokens leaves opening brackets unspaced", () => {
  assert.equal(joinTokens(["(", "a", "+", "b", ")"]), "(a + b)");
});

test("diffTokens marks identical input as equal", () => {
  const ops = diffTokens(tokenize("one two"), tokenize("one two"));
  assert.equal(countChanges(ops), 0);
  assert.ok(ops.every((op) => op.kind === "equal"));
});

test("diffTokens reports a replacement as delete plus insert", () => {
  const ops = diffTokens(tokenize("the brown fox"), tokenize("the red fox"));
  assert.deepEqual(
    ops.map((op) => `${op.kind}:${op.token}`),
    ["equal:the", "delete:brown", "insert:red", "equal:fox"],
  );
});

test("diffTokens handles pure insertion", () => {
  const ops = diffTokens(tokenize("a c"), tokenize("a b c"));
  assert.equal(countChanges(ops), 1);
});

test("clipContext keeps short equal runs intact", () => {
  const ops = diffTokens(tokenize("a b c"), tokenize("a x c"));
  assert.equal(clipContext(ops, 2).length, ops.length);
});

test("clipContext trims leading and trailing runs", () => {
  const text = formatDiff("a b c d e x f g h i j", "a b c d e y f g h i j", 2);
  assert.ok(!text.includes("a b"));
  assert.ok(text.includes("d e [-x-] {+y+} f g"));
});

test("clipContext inserts an ellipsis between changes", () => {
  const ops = diffTokens(tokenize("a b c d e f g h"), tokenize("a x c d e f y h"));
  const tokens = clipContext(ops, 1).map((op) => op.token);
  assert.ok(tokens.includes("..."));
});

test("formatDiff renders inline markers", () => {
  assert.equal(
    formatDiff("hello brave world", "hello big world", 3),
    "hello [-brave-] {+big+} world",
  );
});

test("formatDiff reports identical text as unchanged", () => {
  assert.equal(formatDiff("same text", "same text", 1), "same text");
});
