# word-diff-viewer

Word-level diff viewer for two short texts. Tokens are compared with a longest
common subsequence table and printed inline, with a bounded context window on
each side of every change.

## Quick start

```sh
git clone https://github.com/itekhkrasnosel/word-diff-viewer
cd word-diff-viewer
node --experimental-strip-types src/cli.ts before.txt after.txt --context 2
```

With `before.txt` holding `The quick brown fox jumps` and `after.txt` holding
`The quick red fox jumps`, the viewer prints:

```text
The quick [-brown-] {+red+} fox jumps
```

Exit codes follow the usual diff convention: `0` when both texts are identical,
`1` when differences exist, and `2` for usage or read errors.

## How it works

1. `tokenize` splits each text into words and standalone punctuation.
2. `lcsTable` builds a suffix table over both token arrays.
3. `diffTokens` walks the table and emits equal, delete, and insert operations.
4. `clipContext` drops equal runs further than `context` tokens from a change
   and replaces the gap with `...`.
5. `renderInline` joins tokens back into readable text and marks deletions with
   `[-...-]` and insertions with `{+...+}`.

The comparison is case-sensitive and whitespace-insensitive. Newlines are
treated as token separators, so short paragraphs can be compared as well.

## Options

| Flag | Default | Meaning |
| --- | --- | --- |
| `--context N` | `3` | Equal tokens kept on each side of a change |
| `--help` | none | Print usage and exit with `0` |

The two positional arguments are the input files, left and right.

## Project layout

```text
src/diff.ts        tokenizer, LCS table, context clipping, renderer
src/cli.ts         argument parsing and file loading
tests/diff.test.ts unit tests for the diff pipeline
```

## Development and tests

```sh
node --experimental-strip-types --check src/cli.ts
node --experimental-strip-types --test tests/*.test.ts
```

Only Node built-ins and erasable TypeScript syntax are used, so no build step
or package installation is required.

## Limitations

Very large inputs grow the LCS table quadratically, so the viewer is intended
for short texts rather than whole documents. Tokens are compared literally:
`colour` and `color` are reported as a full replacement rather than a variant.
