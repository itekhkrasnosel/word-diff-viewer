import test from "node:test";
import assert from "node:assert/strict";

import { clipContext, diffTokens, tokenize } from "../src/diff.ts";

test("clipContext keeps only the tail of a leading run", () => {
  const ops = diffTokens(tokenize("a b c d x"), tokenize("a b c d y"));
  const clipped = clipContext(ops, 1);
  assert.deepEqual(
    clipped.map((op) => `${op.kind}:${op.token}`),
    ["equal:...", "equal:d", "delete:x", "insert:y"],
  );
});

test("clipContext rejects a negative window", () => {
  const ops = diffTokens(tokenize("a"), tokenize("b"));
  assert.throws(() => clipContext(ops, -1), RangeError);
});

test("clipContext keeps every token when the window is wide", () => {
  const ops = diffTokens(tokenize("a b c"), tokenize("a x c"));
  const clipped = clipContext(ops, 10);
  assert.equal(clipped.length, ops.length);
  assert.ok(clipped.every((op) => op.token !== "..."));
});
