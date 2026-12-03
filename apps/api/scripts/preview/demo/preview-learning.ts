import type {
  DemoBook,
  DemoLearning,
  DemoSeries,
  DemoViewing,
} from "../../../src/application/demo/demo-learning.ts";
import type {
  DemoSighting,
  DemoWord,
} from "../../../src/application/demo/demo-vocabulary.ts";
import type { CatalogEpisode } from "../../../src/application/learning/catalogs.ts";
import {
  type CalendarDate,
  addDays,
  unsafeCalendarDate,
} from "../../../src/domain/calendar/calendar-date.ts";
import type { ReadingMark } from "../../../src/domain/learning/reading-progress.ts";
import type { PartOfSpeech } from "../../../src/domain/learning/vocabulary.ts";
import { isOnWeeklyCycle } from "./preview-period.ts";

export const PREVIEW_SERIES_NAME = "Harbour Lights";
export const PREVIEW_SERIES_TVMAZE_ID = 9_100_001;
export const VIEWING_CYCLE = [1, 4, 6] as const;
export const VIEWING_DAYS = 63;
export const FRENCH_BOOK = "Les Heures claires";
export const ENGLISH_BOOK = "Small Rivers";
export const FINISHED_BOOK = "The Quiet Cartographer";
export const PAGES_READ_TODAY = 18;

const EPISODE_TVMAZE_ID_BASE = 9_200_000;
const EPISODES_PER_SEASON = 10;
const FRENCH_SUBTITLE_VIEWINGS = 10;

const EPISODE_TITLES = [
  "The Night Ferry",
  "Low Tide",
  "Lanterns",
  "The Harbourmaster",
  "Salt and Iron",
  "Fog Signal",
  "The Regatta",
  "Driftwood",
  "A Quiet Mooring",
  "Storm Season",
  "Homecoming",
  "The Lighthouse Debt",
  "Crossing",
  "Old Charts",
  "The Auction",
  "Ebb",
  "The Wreck",
  "Breakwater",
  "Signals",
  "Winter Harbour",
  "New Moorings",
  "The Inquiry",
  "Ropes",
  "Second Light",
  "The Pilot",
  "Squall Line",
  "The Tender",
  "Slack Water",
  "Last Ferry Out",
  "First Light",
] as const;

function episodesOf(): readonly CatalogEpisode[] {
  return EPISODE_TITLES.map((title, index) => {
    const season = Math.floor(index / EPISODES_PER_SEASON) + 1;
    const number = (index % EPISODES_PER_SEASON) + 1;
    return {
      tvmazeId: EPISODE_TVMAZE_ID_BASE + index + 1,
      season,
      number,
      title,
      airDate: addDays(
        unsafeCalendarDate(2018 + season, 9, 6),
        (number - 1) * 7,
      ),
    };
  });
}

function viewingDays(today: CalendarDate): readonly CalendarDate[] {
  const days: CalendarDate[] = [];
  for (let daysAgo = VIEWING_DAYS - 1; daysAgo >= 0; daysAgo -= 1) {
    if (daysAgo === 0 || isOnWeeklyCycle(daysAgo, VIEWING_CYCLE)) {
      days.push(addDays(today, -daysAgo));
    }
  }
  return days;
}

function viewingsOf(
  episodes: readonly CatalogEpisode[],
  today: CalendarDate,
): readonly DemoViewing[] {
  const days = viewingDays(today);
  const watched = episodes.slice(0, days.length);
  const firstDay = days.length - watched.length;
  return watched.map((episode, index) => ({
    season: episode.season,
    number: episode.number,
    day: days[firstDay + index] ?? today,
    audioLanguage: "english",
    subtitles: index < FRENCH_SUBTITLE_VIEWINGS ? "french" : "english",
  }));
}

function previewSeries(today: CalendarDate): DemoSeries {
  const episodes = episodesOf();
  return {
    tvmazeId: PREVIEW_SERIES_TVMAZE_ID,
    name: PREVIEW_SERIES_NAME,
    premiered: unsafeCalendarDate(2019, 9, 6),
    ended: null,
    network: "Northwind TV",
    tvmazeUrl: null,
    episodes,
    viewings: viewingsOf(episodes, today),
  };
}

function marksBetween(
  today: CalendarDate,
  fromDaysAgo: number,
  toDaysAgo: number,
  everyDays: number,
  firstPage: number,
  pagesPerMark: number,
): ReadingMark[] {
  const marks: ReadingMark[] = [];
  for (let daysAgo = fromDaysAgo; daysAgo >= toDaysAgo; daysAgo -= everyDays) {
    marks.push({
      day: addDays(today, -daysAgo),
      page: firstPage + marks.length * pagesPerMark,
    });
  }
  return marks;
}

function previewBooks(today: CalendarDate): readonly DemoBook[] {
  const finishedMarks = marksBetween(today, 100, 52, 3, 18, 17);
  const frenchMarks = marksBetween(today, 36, 2, 2, 20, 11);
  const frenchPage = frenchMarks.at(-1)?.page ?? 0;
  return [
    {
      title: FINISHED_BOOK,
      authors: ["Mara Ellison"],
      language: "english",
      pageCount: 288,
      status: "finished",
      finishedOn: addDays(today, -52),
      marks: [
        ...finishedMarks.slice(0, -1),
        { day: addDays(today, -52), page: 288 },
      ],
    },
    {
      title: FRENCH_BOOK,
      authors: ["Claire Dumont"],
      language: "french",
      pageCount: 236,
      status: "in_progress",
      finishedOn: null,
      marks: [
        ...frenchMarks,
        { day: today, page: frenchPage + PAGES_READ_TODAY },
      ],
    },
    {
      title: ENGLISH_BOOK,
      authors: ["Jonas Whitlock"],
      language: "english",
      pageCount: 340,
      status: "in_progress",
      finishedOn: null,
      marks: marksBetween(today, 45, 1, 3, 14, 12),
    },
  ];
}

export function generatePreviewLearning(today: CalendarDate): DemoLearning {
  return { series: previewSeries(today), books: previewBooks(today) };
}

interface WordSeed {
  readonly term: string;
  readonly partOfSpeech: PartOfSpeech;
  readonly definition: string;
  readonly translation: string;
  readonly example: string;
}

const PREVIEW_WORDS: readonly WordSeed[] = [
  {
    term: "brine",
    partOfSpeech: "noun",
    definition: "Water that holds a lot of salt.",
    translation: "saumure",
    example: "The nets smelled of brine.",
  },
  {
    term: "moor",
    partOfSpeech: "verb",
    definition: "To tie a boat so that it stays in place.",
    translation: "amarrer",
    example: "They moored the boat by the old pier.",
  },
  {
    term: "squall",
    partOfSpeech: "noun",
    definition: "A sudden, short storm with strong wind.",
    translation: "grain",
    example: "A squall hit the harbour before dawn.",
  },
  {
    term: "wistful",
    partOfSpeech: "adjective",
    definition: "Sadly thinking about something you cannot have.",
    translation: "mélancolique",
    example: "She gave the ferry a wistful look.",
  },
  {
    term: "fathom",
    partOfSpeech: "verb",
    definition: "To understand something after thinking hard about it.",
    translation: "saisir",
    example: "He could not fathom why she left.",
  },
  {
    term: "ledger",
    partOfSpeech: "noun",
    definition: "A book in which money received and spent is written down.",
    translation: "registre",
    example: "The harbourmaster checked the ledger twice.",
  },
  {
    term: "sheepish",
    partOfSpeech: "adjective",
    definition: "Embarrassed because you did something silly.",
    translation: "penaud",
    example: "He came back with a sheepish grin.",
  },
  {
    term: "dawdle",
    partOfSpeech: "verb",
    definition: "To move or act more slowly than needed.",
    translation: "traîner",
    example: "Don't dawdle, the ferry leaves at six.",
  },
  {
    term: "frugal",
    partOfSpeech: "adjective",
    definition: "Careful to spend little money.",
    translation: "économe",
    example: "They lived a frugal life on the island.",
  },
  {
    term: "rummage",
    partOfSpeech: "verb",
    definition: "To search for something by moving things around.",
    translation: "fouiller",
    example: "She rummaged through the drawer for the key.",
  },
  {
    term: "quaint",
    partOfSpeech: "adjective",
    definition: "Attractive in an old-fashioned way.",
    translation: "pittoresque",
    example: "A quaint little village by the sea.",
  },
  {
    term: "hunch",
    partOfSpeech: "noun",
    definition: "A feeling that something is true without proof.",
    translation: "intuition",
    example: "I had a hunch he would come back.",
  },
  {
    term: "tinker",
    partOfSpeech: "verb",
    definition: "To make small changes to something to repair or improve it.",
    translation: "bricoler",
    example: "He spent the evening tinkering with the engine.",
  },
  {
    term: "bleak",
    partOfSpeech: "adjective",
    definition: "Cold, empty and without comfort.",
    translation: "morne",
    example: "The coast looked bleak in November.",
  },
  {
    term: "stern",
    partOfSpeech: "noun",
    definition: "The back part of a boat.",
    translation: "poupe",
    example: "He sat at the stern and watched the wake.",
  },
  {
    term: "reckon",
    partOfSpeech: "verb",
    definition: "To think or suppose.",
    translation: "penser",
    example: "I reckon the storm will pass by noon.",
  },
];

const BOOK_WORD_EVERY = 4;

function sightingOf(index: number, learning: DemoLearning): DemoSighting {
  const english = learning.books.find((book) => book.title === ENGLISH_BOOK);
  const viewings = learning.series.viewings;
  if (
    index % BOOK_WORD_EVERY === BOOK_WORD_EVERY - 1 &&
    english !== undefined
  ) {
    const marks = english.marks;
    const mark =
      marks[
        Math.min(
          marks.length - 1,
          Math.floor(((index + 1) * marks.length) / PREVIEW_WORDS.length),
        )
      ];
    if (mark !== undefined) {
      return {
        place: { kind: "book", title: ENGLISH_BOOK, page: mark.page },
        day: mark.day,
        line: null,
        contextNote: null,
      };
    }
  }
  const viewing =
    viewings[
      Math.min(
        viewings.length - 1,
        Math.floor(((index + 1) * viewings.length) / PREVIEW_WORDS.length) - 1,
      )
    ];
  if (viewing === undefined) {
    throw new Error("The preview series has no viewing to sight a word in");
  }
  return {
    place: { kind: "episode", season: viewing.season, number: viewing.number },
    day: viewing.day,
    line: null,
    contextNote: null,
  };
}

export function generatePreviewVocabulary(
  learning: DemoLearning,
): readonly DemoWord[] {
  return PREVIEW_WORDS.map((word, index) => ({
    term: word.term,
    phonetic: null,
    senses: [
      {
        partOfSpeech: word.partOfSpeech,
        definition: word.definition,
        translation: word.translation,
        example: word.example,
        ownNote: null,
        source: "dictionary",
        sightings: [sightingOf(index, learning)],
      },
    ],
  }));
}
