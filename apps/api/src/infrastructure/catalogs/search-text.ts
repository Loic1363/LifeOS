const DIACRITICS = /\p{Diacritic}/gu;
const SPACES = /\s+/g;
const PLAIN_WORD = /^[\p{L}\p{N}]+$/u;

export const PREFIX_MIN_LENGTH = 3;

export function normalizeSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(DIACRITICS, "")
    .toLowerCase()
    .replace(SPACES, " ")
    .trim();
}

function wordsOf(text: string): readonly string[] {
  const trimmed = text.replace(SPACES, " ").trim();
  return trimmed === "" ? [] : trimmed.split(" ");
}

export function withoutLastWord(text: string): string | null {
  const words = wordsOf(text);
  return words.length < 2 ? null : words.slice(0, -1).join(" ");
}

export function withLastWordOrItsPrefix(text: string): string {
  const words = wordsOf(text);
  const last = words.at(-1);
  if (
    last === undefined ||
    last.length < PREFIX_MIN_LENGTH ||
    !PLAIN_WORD.test(last)
  ) {
    return words.join(" ");
  }
  return [...words.slice(0, -1), `(${last} OR ${last}*)`].join(" ");
}

export function containsTypedText(name: string, typed: string): boolean {
  return normalizeSearchText(name).includes(normalizeSearchText(typed));
}
