const COMBINING_MARKS = /\p{M}/gu;

export function foldName(text: string): string {
  return text.normalize("NFD").replace(COMBINING_MARKS, "").toLowerCase();
}

export function nameMatches(name: string, foldedQuery: string): boolean {
  return foldName(name).includes(foldedQuery);
}
