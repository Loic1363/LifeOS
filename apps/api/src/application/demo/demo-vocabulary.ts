import type { CalendarDate } from "../../domain/calendar/calendar-date.js";
import type { SenseDetails } from "../../domain/learning/vocabulary.js";
import type { DemoBook, DemoLearning, DemoSeries } from "./demo-learning.js";
import {
  DEMO_ENGLISH_BOOK,
  DEMO_WORDS,
  type DemoPlace,
  type DemoSenseSeed,
  type DemoSightingSeed,
} from "./demo-vocabulary-words.js";

export type DemoSightingPlace =
  | {
      readonly kind: "episode";
      readonly season: number;
      readonly number: number;
    }
  | {
      readonly kind: "book";
      readonly title: string;
      readonly page: number;
    }
  | {
      readonly kind: "video";
      readonly youtubeId: string;
    };

export interface DemoSighting {
  readonly place: DemoSightingPlace;
  readonly day: CalendarDate;
  readonly line: string | null;
  readonly contextNote: string | null;
}

export interface DemoSense extends SenseDetails {
  readonly sightings: readonly DemoSighting[];
}

export interface DemoWord {
  readonly term: string;
  readonly phonetic: string | null;
  readonly senses: readonly DemoSense[];
}

function dayOfEpisode(
  series: DemoSeries,
  season: number,
  number: number,
): CalendarDate {
  const viewing = series.viewings.find(
    (candidate) => candidate.season === season && candidate.number === number,
  );
  if (viewing === undefined) {
    throw new Error(
      `The demo vocabulary names an episode that was not watched: ${String(season)}x${String(number)}`,
    );
  }
  return viewing.day;
}

function dayOfPage(
  book: DemoBook,
  page: number,
  today: CalendarDate,
): CalendarDate {
  return book.marks.find((mark) => mark.page >= page)?.day ?? today;
}

function resolve(
  place: DemoPlace,
  learning: DemoLearning,
  book: DemoBook,
  today: CalendarDate,
): Pick<DemoSighting, "place" | "day"> {
  if ("page" in place) {
    return {
      place: { kind: "book", title: book.title, page: place.page },
      day: dayOfPage(book, place.page, today),
    };
  }
  return {
    place: { kind: "episode", season: place.season, number: place.number },
    day: dayOfEpisode(learning.series, place.season, place.number),
  };
}

function senseOf(
  seed: DemoSenseSeed,
  sightings: readonly DemoSighting[],
): DemoSense {
  return {
    partOfSpeech: seed.partOfSpeech,
    definition: seed.definition ?? null,
    translation: seed.translation ?? null,
    example: seed.example ?? null,
    ownNote: seed.ownNote ?? null,
    source: seed.definition === undefined ? "own" : "dictionary",
    sightings,
  };
}

export function generateDemoVocabulary(
  learning: DemoLearning,
  today: CalendarDate,
): readonly DemoWord[] {
  const book = learning.books.find(
    (candidate) => candidate.title === DEMO_ENGLISH_BOOK,
  );
  if (book === undefined) {
    throw new Error(`The demo books do not hold ${DEMO_ENGLISH_BOOK}`);
  }
  const sightingOf = (seed: DemoSightingSeed): DemoSighting => ({
    ...resolve(seed.place, learning, book, today),
    line: seed.line ?? null,
    contextNote: seed.contextNote ?? null,
  });
  return DEMO_WORDS.map((word) => ({
    term: word.term,
    phonetic: word.phonetic ?? null,
    senses: word.senses.map((sense) =>
      senseOf(sense, sense.sightings.map(sightingOf)),
    ),
  }));
}
