import type { VocabularyEntry } from "@lifeos/contracts";
import { formatSightingCount, formatWordCount } from "../../style";
import { PART_OF_SPEECH_LABELS } from "./vocabulary-view";

const DIACRITICS = /\p{Diacritic}/gu;
const SEPARATOR = " · ";

export const PAGE_SEARCH = "Search this vocabulary";
export const OPEN_VOCABULARY = "Open vocabulary";
export const NO_ENTRY_MATCHES = "No word matches.";

function searchable(text: string): string {
  return text.normalize("NFD").replace(DIACRITICS, "").toLocaleLowerCase("en");
}

export function isSearching(text: string): boolean {
  return text.trim() !== "";
}

export function entryMatches(entry: VocabularyEntry, text: string): boolean {
  const wanted = searchable(text.trim());
  return [
    entry.word.term,
    entry.sense.translation,
    entry.sense.ownNote,
    entry.line,
    entry.contextNote,
  ].some(
    (candidate) => candidate !== null && searchable(candidate).includes(wanted),
  );
}

export function meaningOf(entry: VocabularyEntry): string | null {
  return entry.sense.translation ?? entry.sense.ownNote;
}

export function ownNoteBesideMeaning(entry: VocabularyEntry): string | null {
  return entry.sense.translation === null ? null : entry.sense.ownNote;
}

export function partOfSpeechText(entry: VocabularyEntry): string {
  return PART_OF_SPEECH_LABELS[entry.sense.partOfSpeech].toLowerCase();
}

export function distinctWords(entries: readonly VocabularyEntry[]): number {
  return new Set(entries.map((entry) => entry.word.id)).size;
}

export function wordsAndSightings(words: number, sightings: number): string {
  return [formatWordCount(words), formatSightingCount(sightings)].join(
    SEPARATOR,
  );
}

export function matchLine(
  entries: readonly VocabularyEntry[],
  totalWords: number,
): string {
  return `${String(distinctWords(entries))} of ${formatWordCount(totalWords)}`;
}

export function playLabel(term: string): string {
  return `Play the pronunciation of ${term}`;
}
