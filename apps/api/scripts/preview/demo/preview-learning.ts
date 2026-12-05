import {
  type DemoBook,
  type DemoLearning,
  type DemoSeries,
  type DemoVideo,
  type DemoViewing,
  demoVideosFrom,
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

const ENGLISH_LESSONS = {
  channel: "Brackenmoor English",
  channelId: "UClifeospreviewchannel01",
};
const WORKSHOP = {
  channel: "Saltmarsh Workshop",
  channelId: "UClifeospreviewchannel02",
};
const HISTORY = {
  channel: "Quillfeather History",
  channelId: "UClifeospreviewchannel03",
};
const KITCHEN = { channel: "Northwind Kitchen", channelId: null };

export const DINGHY_VIDEO = "LfOSprev004";
export const PHRASAL_VERBS_VIDEO = "LfOSprev001";
export const LIGHTHOUSE_VIDEO = "LfOSprev006";
export const REWATCHED_VIDEO = "LfOSprev003";

export const PREVIEW_VIDEOS: readonly (Omit<DemoVideo, "day"> & {
  readonly daysAgo: number;
})[] = [
  {
    ...ENGLISH_LESSONS,
    youtubeId: PHRASAL_VERBS_VIDEO,
    title: "Ten phrasal verbs you hear at the harbour",
    durationSeconds: 702,
    daysAgo: 112,
  },
  {
    ...KITCHEN,
    youtubeId: "LfOSprev002",
    title: "A week of soups from one pot",
    durationSeconds: 774,
    daysAgo: 96,
  },
  {
    ...ENGLISH_LESSONS,
    youtubeId: REWATCHED_VIDEO,
    title: "How to sound polite when you disagree",
    durationSeconds: 495,
    daysAgo: 81,
  },
  {
    ...WORKSHOP,
    youtubeId: DINGHY_VIDEO,
    title: "Restoring a clinker dinghy, part 1",
    durationSeconds: 1650,
    daysAgo: 67,
  },
  {
    ...WORKSHOP,
    youtubeId: "LfOSprev005",
    title: "Restoring a clinker dinghy, part 2",
    durationSeconds: 1872,
    daysAgo: 52,
  },
  {
    ...HISTORY,
    youtubeId: LIGHTHOUSE_VIDEO,
    title: "Why lighthouses needed keepers",
    durationSeconds: 1325,
    daysAgo: 38,
  },
  {
    ...KITCHEN,
    youtubeId: "LfOSprev007",
    title: "Bread without a recipe",
    durationSeconds: 566,
    daysAgo: 24,
  },
  {
    ...HISTORY,
    youtubeId: "LfOSprev008",
    title: "The short life of the pneumatic post",
    durationSeconds: 998,
    daysAgo: 11,
  },
  {
    ...ENGLISH_LESSONS,
    youtubeId: REWATCHED_VIDEO,
    title: "How to sound polite when you disagree",
    durationSeconds: 495,
    daysAgo: 4,
  },
  {
    ...WORKSHOP,
    youtubeId: "LfOSprev009",
    title: "Sharpening a hand plane the slow way",
    durationSeconds: 1127,
    daysAgo: 0,
  },
];

export function generatePreviewLearning(today: CalendarDate): DemoLearning {
  return {
    series: previewSeries(today),
    books: previewBooks(today),
    videos: demoVideosFrom(PREVIEW_VIDEOS, today),
  };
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

interface VideoWordSeed extends WordSeed {
  readonly video: string;
}

const PREVIEW_VIDEO_WORDS: readonly VideoWordSeed[] = [
  {
    video: PHRASAL_VERBS_VIDEO,
    term: "cast off",
    partOfSpeech: "verb",
    definition: "To untie a boat so that it can leave.",
    translation: "larguer les amarres",
    example: "We cast off before the tide turned.",
  },
  {
    video: PHRASAL_VERBS_VIDEO,
    term: "haul in",
    partOfSpeech: "verb",
    definition: "To pull something heavy towards you with effort.",
    translation: "remonter",
    example: "They hauled in the nets at dawn.",
  },
  {
    video: DINGHY_VIDEO,
    term: "clinker",
    partOfSpeech: "adjective",
    definition: "Built with planks that overlap along their edges.",
    translation: "à clin",
    example: "A clinker hull is strong and light.",
  },
  {
    video: DINGHY_VIDEO,
    term: "caulk",
    partOfSpeech: "verb",
    definition: "To fill the gaps between planks so that no water comes in.",
    translation: "calfater",
    example: "He caulked the seams with cotton.",
  },
  {
    video: LIGHTHOUSE_VIDEO,
    term: "wick",
    partOfSpeech: "noun",
    definition: "The string in a lamp or a candle that burns.",
    translation: "mèche",
    example: "The keeper trimmed the wick every night.",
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

function videoSightingOf(
  youtubeId: string,
  learning: DemoLearning,
): DemoSighting {
  const video = learning.videos.find(
    (candidate) => candidate.youtubeId === youtubeId,
  );
  if (video === undefined) {
    throw new Error(`The preview has no video ${youtubeId} to sight a word in`);
  }
  return {
    place: { kind: "video", youtubeId },
    day: video.day,
    line: null,
    contextNote: null,
  };
}

function wordOf(word: WordSeed, sighting: DemoSighting): DemoWord {
  return {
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
        sightings: [sighting],
      },
    ],
  };
}

export function generatePreviewVocabulary(
  learning: DemoLearning,
): readonly DemoWord[] {
  return [
    ...PREVIEW_WORDS.map((word, index) =>
      wordOf(word, sightingOf(index, learning)),
    ),
    ...PREVIEW_VIDEO_WORDS.map((word) =>
      wordOf(word, videoSightingOf(word.video, learning)),
    ),
  ];
}
