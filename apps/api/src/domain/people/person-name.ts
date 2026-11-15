export const PERSON_NAME_MIN_LENGTH = 1;
export const PERSON_NAME_MAX_LENGTH = 40;

const WHITESPACE_RUN = /\s+/g;
const COMBINING_MARKS = /\p{M}/gu;

export function displayPersonName(text: string): string {
  return text.replace(WHITESPACE_RUN, " ").trim();
}

export function normalizePersonName(text: string): string {
  return displayPersonName(text)
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .toLowerCase();
}

export function samePerson(left: string, right: string): boolean {
  return normalizePersonName(left) === normalizePersonName(right);
}

export function distinctPeople(names: readonly string[]): readonly string[] {
  const seen = new Set<string>();
  const distinct: string[] = [];
  for (const name of names) {
    const normalized = normalizePersonName(name);
    if (!seen.has(normalized)) {
      seen.add(normalized);
      distinct.push(displayPersonName(name));
    }
  }
  return distinct;
}
