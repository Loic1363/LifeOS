const DIACRITICS = /\p{Diacritic}/gu;
const WHITESPACE_RUN = /\s+/g;
const WORD_BREAK = /[\s-]+/;
const SEPARATOR = ",";

export const NAME_SUGGESTION_LIMIT = 6;

export function tidyName(name: string): string {
  return name.replace(WHITESPACE_RUN, " ").trim();
}

export function foldName(name: string): string {
  return tidyName(name)
    .normalize("NFD")
    .replace(DIACRITICS, "")
    .toLocaleLowerCase("en");
}

function distinctNames(names: readonly string[]): readonly string[] {
  const seen = new Set<string>();
  return names.filter((name) => {
    const folded = foldName(name);
    if (folded === "" || seen.has(folded)) {
      return false;
    }
    seen.add(folded);
    return true;
  });
}

export function namesOf(text: string): readonly string[] {
  return distinctNames(text.split(SEPARATOR).map(tidyName));
}

export function completedPart(text: string): string {
  return text.slice(0, text.lastIndexOf(SEPARATOR) + 1);
}

function separatorsIn(text: string): number {
  return text.split(SEPARATOR).length - 1;
}

export function completesAName(previous: string, next: string): boolean {
  return separatorsIn(next) > separatorsIn(previous);
}

export function nameBeingTyped(text: string): string {
  return tidyName(text.slice(completedPart(text).length));
}

function startsAWord(folded: string, typed: string): boolean {
  return folded.split(WORD_BREAK).some((word) => word.startsWith(typed));
}

export function suggestedNames(
  text: string,
  known: readonly string[],
  limit: number = NAME_SUGGESTION_LIMIT,
): readonly string[] {
  const typed = foldName(nameBeingTyped(text));
  const taken = new Set(namesOf(completedPart(text)).map(foldName));
  return distinctNames(known)
    .filter((name) => {
      const folded = foldName(name);
      return (
        !taken.has(folded) &&
        folded !== typed &&
        (typed === "" || folded.startsWith(typed) || startsAWord(folded, typed))
      );
    })
    .slice(0, limit);
}

export function withSuggestedName(text: string, name: string): string {
  const completed = completedPart(text).trimEnd();
  return completed === "" ? name : `${completed} ${name}`;
}
