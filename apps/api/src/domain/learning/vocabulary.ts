import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import { IssueCollector, type Validated } from "../validation/issue.js";

export const PARTS_OF_SPEECH = [
  "noun",
  "verb",
  "adjective",
  "adverb",
  "pronoun",
  "preposition",
  "conjunction",
  "determiner",
  "interjection",
  "phrase",
  "other",
] as const;
export const SENSE_SOURCES = ["dictionary", "own"] as const;

export type PartOfSpeech = (typeof PARTS_OF_SPEECH)[number];
export type SenseSource = (typeof SENSE_SOURCES)[number];

export const DEFINITION_REQUIRED_MESSAGE =
  "a dictionary sense needs its definition";
export const MEANING_REQUIRED_MESSAGE =
  "a sense needs a French translation or an own note";
export const PAGE_ONLY_IN_A_BOOK_MESSAGE =
  "only a sighting in a book has a page";

export interface SenseTexts {
  readonly partOfSpeech: PartOfSpeech;
  readonly definition: string | null;
  readonly translation: string | null;
  readonly example: string | null;
  readonly ownNote: string | null;
}

export interface SenseDetails extends SenseTexts {
  readonly source: SenseSource;
}

export interface EpisodePlace {
  readonly kind: "episode";
  readonly seriesId: number;
  readonly seriesName: string;
  readonly episodeId: number;
  readonly season: number;
  readonly number: number;
  readonly title: string;
}

export interface BookPlace {
  readonly kind: "book";
  readonly bookId: number;
  readonly title: string;
  readonly page: number | null;
}

export interface VideoPlace {
  readonly kind: "video";
  readonly videoId: number;
  readonly title: string;
  readonly channel: string;
}

export type SightingPlace = EpisodePlace | BookPlace | VideoPlace;

export interface Sighting {
  readonly id: number;
  readonly place: SightingPlace;
  readonly day: CalendarDate;
  readonly line: string | null;
  readonly contextNote: string | null;
}

export interface SightingEdit {
  readonly day: CalendarDate;
  readonly line: string | null;
  readonly contextNote: string | null;
  readonly page: number | null;
}

export interface Sense extends SenseDetails {
  readonly id: number;
  readonly sightings: readonly Sighting[];
}

export interface Word {
  readonly id: number;
  readonly term: string;
  readonly phonetic: string | null;
  readonly audioId: number | null;
  readonly sourceUrl: string | null;
  readonly senses: readonly Sense[];
}

export function textOrNull(text: string | null | undefined): string | null {
  const trimmed = text?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
}

export function cleanSenseTexts(texts: SenseTexts): SenseTexts {
  return {
    partOfSpeech: texts.partOfSpeech,
    definition: textOrNull(texts.definition),
    translation: textOrNull(texts.translation),
    example: textOrNull(texts.example),
    ownNote: textOrNull(texts.ownNote),
  };
}

export function validateSense(
  details: SenseDetails,
  path: readonly string[] = [],
): Validated<SenseDetails> {
  const cleaned = { ...cleanSenseTexts(details), source: details.source };
  const issues = new IssueCollector();
  if (cleaned.source === "dictionary" && cleaned.definition === null) {
    issues.add([...path, "definition"], DEFINITION_REQUIRED_MESSAGE);
  }
  if (cleaned.translation === null && cleaned.ownNote === null) {
    issues.add([...path, "translation"], MEANING_REQUIRED_MESSAGE);
  }
  return issues.result(() => cleaned);
}

export function validateSightingEdit(
  place: SightingPlace,
  edit: SightingEdit,
  path: readonly string[] = [],
): Validated<SightingEdit> {
  const issues = new IssueCollector();
  if (place.kind !== "book" && edit.page !== null) {
    issues.add([...path, "page"], PAGE_ONLY_IN_A_BOOK_MESSAGE);
  }
  return issues.result(() => ({
    day: edit.day,
    line: textOrNull(edit.line),
    contextNote: textOrNull(edit.contextNote),
    page: edit.page,
  }));
}

export function isLastSense(word: Word, senseId: number): boolean {
  return word.senses.length === 1 && word.senses[0]?.id === senseId;
}

export function sourceAfterEdit(
  before: SenseDetails,
  after: SenseTexts,
): SenseSource {
  const edited = cleanSenseTexts(after);
  return before.definition === edited.definition &&
    before.translation === edited.translation
    ? before.source
    : "own";
}

export function meaningOf(sense: SenseTexts): string | null {
  return sense.translation ?? sense.ownNote;
}

export function newestSightingFirst(left: Sighting, right: Sighting): number {
  return compareCalendarDates(right.day, left.day) || right.id - left.id;
}

export function sightingsOf(word: Word): readonly Sighting[] {
  return word.senses
    .flatMap((sense) => sense.sightings)
    .sort(newestSightingFirst);
}

export function latestSighting(word: Word): Sighting | null {
  return sightingsOf(word)[0] ?? null;
}

export function sightingCount(word: Word): number {
  return word.senses.reduce((sum, sense) => sum + sense.sightings.length, 0);
}
