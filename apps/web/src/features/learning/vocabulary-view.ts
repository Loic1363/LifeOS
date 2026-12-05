import type {
  PartOfSpeech,
  SenseSource,
  SightingPlace,
  TranslationOutcome,
  VocabularyFilters,
  VocabularySort,
  WordDetail,
} from "@lifeos/contracts";
import type { VocabularyQuery } from "../../data";
import {
  bookVocabularyTarget,
  seriesVocabularyTarget,
  type VocabularyTarget,
} from "./vocabulary-target";
import {
  formatEpisodeCode,
  formatMeaningCount,
  formatPageReference,
  formatSightingCount,
} from "../../style";

const SEPARATOR = " · ";

export const PART_OF_SPEECH_LABELS: Readonly<Record<PartOfSpeech, string>> = {
  noun: "Noun",
  verb: "Verb",
  adjective: "Adjective",
  adverb: "Adverb",
  pronoun: "Pronoun",
  preposition: "Preposition",
  conjunction: "Conjunction",
  determiner: "Determiner",
  interjection: "Interjection",
  phrase: "Phrase",
  other: "Other",
};

export const PART_OF_SPEECH_OPTIONS = (
  Object.entries(PART_OF_SPEECH_LABELS) as [PartOfSpeech, string][]
).map(([value, label]) => ({ value, label }));

export const SENSE_SOURCE_LABELS: Readonly<Record<SenseSource, string>> = {
  dictionary: "Dictionary",
  own: "Own",
};

export const SORT_OPTIONS: readonly {
  value: VocabularySort;
  label: string;
}[] = [
  { value: "recent", label: "Recent" },
  { value: "alphabetical", label: "A to Z" },
  { value: "most_met", label: "Most met" },
];

export const TRANSLATION_NOTES: Readonly<
  Record<Exclude<TranslationOutcome, "complete">, string>
> = {
  allowance_used_up:
    "Today's translation allowance is used up. Meanings without French show their definition alone; write the French yourself.",
  unavailable:
    "The translator can't be reached. Meanings without French show their definition alone; write the French yourself.",
};

export function quoted(line: string): string {
  return `“${line}”`;
}

export function placeLabel(place: SightingPlace): string {
  if (place.kind === "episode") {
    return `${place.seriesName} ${formatEpisodeCode(place.season, place.number)}`;
  }
  if (place.kind === "video") {
    return place.title;
  }
  return place.page === null
    ? place.title
    : `${place.title}, ${formatPageReference(place.page)}`;
}

export function placeTitle(place: SightingPlace): string {
  if (place.kind === "book") {
    return placeLabel(place);
  }
  if (place.kind === "video") {
    return `${place.title}${SEPARATOR}${place.channel}`;
  }
  return [
    place.seriesName,
    formatEpisodeCode(place.season, place.number),
    place.title,
  ]
    .filter((part) => part !== "")
    .join(SEPARATOR);
}

function samePlace(left: SightingPlace, right: SightingPlace): boolean {
  if (left.kind === "episode" && right.kind === "episode") {
    return left.episodeId === right.episodeId;
  }
  if (left.kind === "video" && right.kind === "video") {
    return left.videoId === right.videoId;
  }
  return (
    left.kind === "book" &&
    right.kind === "book" &&
    left.bookId === right.bookId &&
    left.page === right.page
  );
}

export function placesMet(word: WordDetail): readonly SightingPlace[] {
  const newestFirst = word.senses
    .flatMap((sense) => sense.sightings)
    .sort(
      (left, right) => right.day.localeCompare(left.day) || right.id - left.id,
    );
  const places: SightingPlace[] = [];
  for (const { place } of newestFirst) {
    if (!places.some((known) => samePlace(known, place))) {
      places.push(place);
    }
  }
  return places;
}

export function alsoMetLine(word: WordDetail): string | null {
  const [, ...others] = placesMet(word);
  return others.length === 0
    ? null
    : `Also met in ${others.map(placeLabel).join(", ")}`;
}

function counted(count: number, one: string, text: string): string {
  return count === 1 ? one : text;
}

export function wordRemovalQuestion(word: WordDetail): string {
  const meanings = counted(
    word.senses.length,
    "its meaning",
    `its ${formatMeaningCount(word.senses.length)}`,
  );
  return word.sightingCount === 0
    ? `Remove "${word.term}" with ${meanings}?`
    : `Remove "${word.term}" with ${meanings} and ${formatSightingCount(word.sightingCount)}?`;
}

export function senseRemovalQuestion(sightings: number): string {
  return sightings === 0
    ? "Remove this meaning?"
    : `Remove this meaning and its ${counted(sightings, "sighting", formatSightingCount(sightings))}?`;
}

export function lastSenseRemovalQuestion(term: string): string {
  return `Remove this meaning and the word "${term}"?`;
}

export const EVERYWHERE = "all";

export interface VocabularyFilterChoice {
  readonly where: string;
  readonly season: string;
  readonly episode: string;
}

export const NO_FILTER: VocabularyFilterChoice = {
  where: EVERYWHERE,
  season: EVERYWHERE,
  episode: EVERYWHERE,
};

export interface FilterOption {
  readonly value: string;
  readonly label: string;
}

const SERIES_PREFIX = "series:";
const BOOK_PREFIX = "book:";
const VIDEO_PREFIX = "video:";

function seriesIdOf(where: string): number | undefined {
  return where.startsWith(SERIES_PREFIX)
    ? Number(where.slice(SERIES_PREFIX.length))
    : undefined;
}

function bookIdOf(where: string): number | undefined {
  return where.startsWith(BOOK_PREFIX)
    ? Number(where.slice(BOOK_PREFIX.length))
    : undefined;
}

function videoIdOf(where: string): number | undefined {
  return where.startsWith(VIDEO_PREFIX)
    ? Number(where.slice(VIDEO_PREFIX.length))
    : undefined;
}

export function whereOptions(
  filters: VocabularyFilters,
): readonly FilterOption[] {
  return [
    { value: EVERYWHERE, label: "Everywhere" },
    ...filters.series.map((series) => ({
      value: `${SERIES_PREFIX}${String(series.seriesId)}`,
      label: series.name,
    })),
    ...filters.books.map((book) => ({
      value: `${BOOK_PREFIX}${String(book.bookId)}`,
      label: book.title,
    })),
    ...filters.videos.map((video) => ({
      value: `${VIDEO_PREFIX}${String(video.videoId)}`,
      label: video.title,
    })),
  ];
}

export function seasonOptions(
  filters: VocabularyFilters,
  choice: VocabularyFilterChoice,
): readonly FilterOption[] {
  const series = filters.series.find(
    (candidate) => candidate.seriesId === seriesIdOf(choice.where),
  );
  return series === undefined
    ? []
    : [
        { value: EVERYWHERE, label: "All seasons" },
        ...series.seasons.map((season) => ({
          value: String(season.number),
          label: `Season ${String(season.number)}`,
        })),
      ];
}

export function episodeOptions(
  filters: VocabularyFilters,
  choice: VocabularyFilterChoice,
): readonly FilterOption[] {
  const season = filters.series
    .find((candidate) => candidate.seriesId === seriesIdOf(choice.where))
    ?.seasons.find((candidate) => String(candidate.number) === choice.season);
  return season === undefined
    ? []
    : [
        { value: EVERYWHERE, label: "All episodes" },
        ...season.episodes.map((episode) => ({
          value: String(episode.episodeId),
          label: `E${String(episode.number)}${SEPARATOR}${episode.title}`,
        })),
      ];
}

export function vocabularyQueryOf(
  text: string,
  choice: VocabularyFilterChoice,
  sort: VocabularySort,
): VocabularyQuery {
  const seriesId = seriesIdOf(choice.where);
  const inSeason = seriesId !== undefined && choice.season !== EVERYWHERE;
  return {
    text,
    seriesId,
    bookId: bookIdOf(choice.where),
    videoId: videoIdOf(choice.where),
    season: inSeason ? Number(choice.season) : undefined,
    episodeId:
      inSeason && choice.episode !== EVERYWHERE
        ? Number(choice.episode)
        : undefined,
    sort,
  };
}

export function vocabularyTargetOf(
  choice: VocabularyFilterChoice,
): VocabularyTarget | null {
  const seriesId = seriesIdOf(choice.where);
  if (seriesId !== undefined) {
    return seriesVocabularyTarget(
      seriesId,
      choice.season === EVERYWHERE || choice.episode === EVERYWHERE
        ? null
        : Number(choice.episode),
    );
  }
  const bookId = bookIdOf(choice.where);
  return bookId === undefined ? null : bookVocabularyTarget(bookId);
}

export function isFiltered(
  text: string,
  choice: VocabularyFilterChoice,
): boolean {
  return text.trim() !== "" || choice.where !== EVERYWHERE;
}
