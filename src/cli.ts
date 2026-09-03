#!/usr/bin/env node
import { readFileSync } from "node:fs";

import { countChanges, diffTokens, formatDiff, tokenize } from "./diff.ts";

const USAGE = [
  "usage: wdiff <left> <right> [--context N]",
  "",
  "Print word-level differences between two short text files.",
  "Exit codes: 0 identical, 1 differences, 2 usage or read error.",
].join("\n");

export class HelpRequested extends Error {}

export interface Options {
  leftPath: string;
  rightPath: string;
  context: number;
}

export function parseArgs(argv: string[]): Options {
  const positional: string[] = [];
  let context = 3;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--context") {
      const raw = argv[index + 1];
      if (raw === undefined) {
        throw new Error("--context requires a number");
      }
      const parsed = Number.parseInt(raw, 10);
      if (!Number.isInteger(parsed) || parsed < 0) {
        throw new Error("--context must be a non-negative integer");
      }
      context = parsed;
      index += 1;
    } else if (arg === "--help" || arg === "-h") {
      throw new HelpRequested();
    } else if (arg.startsWith("--")) {
      throw new Error(`unknown flag: ${arg}`);
    } else {
      positional.push(arg);
    }
  }
  if (positional.length !== 2) {
    throw new Error("expected two file paths");
  }
  return { leftPath: positional[0], rightPath: positional[1], context };
}

export function run(argv: string[]): number {
  let options: Options;
  try {
    options = parseArgs(argv);
  } catch (error) {
    if (error instanceof HelpRequested) {
      console.log(USAGE);
      return 0;
    }
    console.error(`wdiff: ${(error as Error).message}`);
    console.error(USAGE);
    return 2;
  }
  let left: string;
  let right: string;
  try {
    left = readFileSync(options.leftPath, "utf8");
    right = readFileSync(options.rightPath, "utf8");
  } catch (error) {
    console.error(`wdiff: cannot read input: ${(error as Error).message}`);
    return 2;
  }
  const ops = diffTokens(tokenize(left), tokenize(right));
  if (countChanges(ops) === 0) {
    console.log("no differences");
    return 0;
  }
  console.log(formatDiff(left, right, options.context));
  return 1;
}

const invoked = process.argv[1] ?? "";
if (invoked.endsWith("cli.ts") || invoked.endsWith("cli.js")) {
  process.exitCode = run(process.argv.slice(2));
}
