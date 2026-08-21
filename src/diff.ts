export type Token = string;

const TOKEN_PATTERN = /[A-Za-z0-9_]+|[^\sA-Za-z0-9_]/g;

export function tokenize(text: string): Token[] {
  const matches = text.match(TOKEN_PATTERN);
  return matches === null ? [] : matches;
}

export function joinTokens(tokens: Token[]): string {
  return tokens.join(" ");
}
