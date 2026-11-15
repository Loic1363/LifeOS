const APOSTROPHE_VARIANTS = /[‘’‛ʼ`´]/g;
const WHITESPACE_RUN = /\s+/g;
const INFINITIVE_MARKER = /^to\s+(?=\S)/i;

export function displayTerm(text: string): string {
  return text
    .replace(APOSTROPHE_VARIANTS, "'")
    .replace(WHITESPACE_RUN, " ")
    .trim();
}

export function normalizeTerm(text: string): string {
  return displayTerm(text).toLocaleLowerCase("en");
}

export function sameTerm(left: string, right: string): boolean {
  return normalizeTerm(left) === normalizeTerm(right);
}

export function withoutInfinitiveMarker(term: string): string {
  return displayTerm(term).replace(INFINITIVE_MARKER, "");
}

export function lookupCandidates(text: string): readonly string[] {
  const typed = displayTerm(text);
  const lowered = normalizeTerm(text);
  return [
    ...new Set([
      typed,
      lowered,
      withoutInfinitiveMarker(typed),
      withoutInfinitiveMarker(lowered),
    ]),
  ].filter((candidate) => candidate !== "");
}
