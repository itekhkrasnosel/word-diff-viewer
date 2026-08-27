export type Token = string;

export type DiffOpKind = "equal" | "insert" | "delete";

export interface DiffOp {
  kind: DiffOpKind;
  token: Token;
}

export interface Segment {
  kind: "equal" | "change";
  text: string;
}

const TOKEN_PATTERN = /[A-Za-z0-9_]+|[^\sA-Za-z0-9_]/g;

const NO_SPACE_BEFORE = new Set([",", ".", ";", ":", "!", "?", ")", "]", "}", "'", "\""]);
const NO_SPACE_AFTER = new Set(["(", "[", "{", "'", "\""]);

export function tokenize(text: string): Token[] {
  const matches = text.match(TOKEN_PATTERN);
  return matches === null ? [] : matches;
}

export function joinTokens(tokens: Token[]): string {
  let out = "";
  for (const token of tokens) {
    if (out.length === 0) {
      out = token;
      continue;
    }
    const previous = out[out.length - 1];
    const attach = NO_SPACE_BEFORE.has(token) || NO_SPACE_AFTER.has(previous);
    out = attach ? out + token : out + " " + token;
  }
  return out;
}

export function lcsTable(left: Token[], right: Token[]): number[][] {
  const rows = left.length + 1;
  const cols = right.length + 1;
  const table: number[][] = [];
  for (let row = 0; row < rows; row += 1) {
    table.push(new Array<number>(cols).fill(0));
  }
  for (let row = left.length - 1; row >= 0; row -= 1) {
    for (let col = right.length - 1; col >= 0; col -= 1) {
      table[row][col] = left[row] === right[col]
        ? table[row + 1][col + 1] + 1
        : Math.max(table[row + 1][col], table[row][col + 1]);
    }
  }
  return table;
}

export function diffTokens(left: Token[], right: Token[]): DiffOp[] {
  const table = lcsTable(left, right);
  const ops: DiffOp[] = [];
  let row = 0;
  let col = 0;
  while (row < left.length && col < right.length) {
    if (left[row] === right[col]) {
      ops.push({ kind: "equal", token: left[row] });
      row += 1;
      col += 1;
    } else if (table[row + 1][col] >= table[row][col + 1]) {
      ops.push({ kind: "delete", token: left[row] });
      row += 1;
    } else {
      ops.push({ kind: "insert", token: right[col] });
      col += 1;
    }
  }
  while (row < left.length) {
    ops.push({ kind: "delete", token: left[row] });
    row += 1;
  }
  while (col < right.length) {
    ops.push({ kind: "insert", token: right[col] });
    col += 1;
  }
  return ops;
}

export function clipContext(ops: DiffOp[], context: number): DiffOp[] {
  if (context < 0) {
    throw new RangeError("context must be zero or greater");
  }
  const clipped: DiffOp[] = [];
  let index = 0;
  while (index < ops.length) {
    const op = ops[index];
    if (op.kind !== "equal") {
      clipped.push(op);
      index += 1;
      continue;
    }
    let end = index;
    while (end < ops.length && ops[end].kind === "equal") {
      end += 1;
    }
    const runLength = end - index;
    if (runLength <= context * 2) {
      for (let cursor = index; cursor < end; cursor += 1) {
        clipped.push(ops[cursor]);
      }
    } else if (index === 0) {
      clipped.push({ kind: "equal", token: "..." });
      for (let cursor = end - context; cursor < end; cursor += 1) {
        clipped.push(ops[cursor]);
      }
    } else if (end === ops.length) {
      for (let cursor = index; cursor < index + context; cursor += 1) {
        clipped.push(ops[cursor]);
      }
      clipped.push({ kind: "equal", token: "..." });
    } else {
      for (let cursor = index; cursor < index + context; cursor += 1) {
        clipped.push(ops[cursor]);
      }
      clipped.push({ kind: "equal", token: "..." });
      for (let cursor = end - context; cursor < end; cursor += 1) {
        clipped.push(ops[cursor]);
      }
    }
    index = end;
  }
  return clipped;
}

export function renderInline(ops: DiffOp[]): string {
  const segments: Segment[] = [];
  let index = 0;
  while (index < ops.length) {
    const op = ops[index];
    if (op.kind === "equal") {
      let end = index;
      while (end < ops.length && ops[end].kind === "equal") {
        end += 1;
      }
      const tokens = ops.slice(index, end).map((item) => item.token);
      segments.push({ kind: "equal", text: joinTokens(tokens) });
      index = end;
      continue;
    }
    const removed: Token[] = [];
    const added: Token[] = [];
    while (index < ops.length && ops[index].kind !== "equal") {
      const change = ops[index];
      if (change.kind === "delete") {
        removed.push(change.token);
      } else {
        added.push(change.token);
      }
      index += 1;
    }
    const parts: string[] = [];
    if (removed.length > 0) {
      parts.push(`[-${joinTokens(removed)}-]`);
    }
    if (added.length > 0) {
      parts.push(`{+${joinTokens(added)}+}`);
    }
    segments.push({ kind: "change", text: parts.join(" ") });
  }
  const joined = segments
    .map((segment) => segment.text)
    .filter((text) => text.length > 0)
    .join(" ");
  return joined.replace(/\s+([,.;:!?])/g, "$1").trim();
}

export function countChanges(ops: DiffOp[]): number {
  return ops.filter((op) => op.kind !== "equal").length;
}

export function formatDiff(left: string, right: string, context: number): string {
  const ops = diffTokens(tokenize(left), tokenize(right));
  const clipped = clipContext(ops, context);
  return renderInline(clipped);
}
