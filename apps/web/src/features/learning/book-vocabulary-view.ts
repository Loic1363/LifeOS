import type { BookVocabulary, BookVocabularyEntry } from "@lifeos/contracts";
import {
  entryMatches,
  isSearching,
  wordsAndSightings,
} from "./vocabulary-entry-view";

export const NO_PAGE = "No page";
export const NO_WORD_NOTED_IN_BOOK = "No word noted in this book yet.";
export const BOOK_PANEL_WORDS = 5;

export interface BookVocabularySections {
  readonly paged: readonly BookVocabularyEntry[];
  readonly unpaged: readonly BookVocabularyEntry[];
}

export function listedEntries(
  vocabulary: BookVocabulary,
  text: string,
): readonly BookVocabularyEntry[] {
  return isSearching(text)
    ? vocabulary.entries.filter((entry) => entryMatches(entry, text))
    : vocabulary.entries;
}

export function sectionsOf(
  entries: readonly BookVocabularyEntry[],
): BookVocabularySections {
  return {
    paged: entries.filter((entry) => entry.page !== null),
    unpaged: entries.filter((entry) => entry.page === null),
  };
}

export function bookTotalsLine(totals: BookVocabulary["totals"]): string {
  return wordsAndSightings(totals.words, totals.sightings);
}

function newestFirst(
  left: BookVocabularyEntry,
  right: BookVocabularyEntry,
): number {
  return (
    right.day.localeCompare(left.day) || right.sightingId - left.sightingId
  );
}

export function latestWords(
  vocabulary: BookVocabulary,
  limit: number = BOOK_PANEL_WORDS,
): readonly BookVocabularyEntry[] {
  const latest: BookVocabularyEntry[] = [];
  for (const entry of [...vocabulary.entries].sort(newestFirst)) {
    if (!latest.some((other) => other.word.id === entry.word.id)) {
      latest.push(entry);
    }
  }
  return latest.slice(0, limit);
}
