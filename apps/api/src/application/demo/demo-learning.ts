import {
  type CalendarDate,
  addDays,
  parseCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import type {
  LearningLanguage,
  SubtitleChoice,
} from "../../domain/learning/learning-values.js";
import type { ReadingMark } from "../../domain/learning/reading-progress.js";
import type {
  BookDescription,
  BookState,
} from "../learning/book-repository.js";
import type { CatalogEpisode } from "../learning/catalogs.js";
import type { SeriesDescription } from "../learning/series-repository.js";
import { THE_OFFICE_FIRST_SEASONS } from "./demo-office-episodes.js";

export interface DemoViewing {
  readonly season: number;
  readonly number: number;
  readonly day: CalendarDate;
  readonly audioLanguage: LearningLanguage;
  readonly subtitles: SubtitleChoice;
}

export interface DemoSeries extends SeriesDescription {
  readonly episodes: readonly CatalogEpisode[];
  readonly viewings: readonly DemoViewing[];
}

export interface DemoBook extends BookDescription, BookState {
  readonly marks: readonly ReadingMark[];
}

export interface DemoVideo {
  readonly youtubeId: string;
  readonly title: string;
  readonly channel: string;
  readonly channelId: string | null;
  readonly durationSeconds: number;
  readonly day: CalendarDate;
}

export interface DemoLearning {
  readonly series: DemoSeries;
  readonly books: readonly DemoBook[];
  readonly videos: readonly DemoVideo[];
}

export const DEMO_VIEWING_DAYS = 35;
export const DEMO_LATEST_SEASON = 3;
export const DEMO_LATEST_EPISODE = 12;
export const DEMO_PAGES_READ_TODAY = 30;

const FRENCH_SUBTITLES_VIEWINGS = 10;
const REWATCHED: readonly (readonly [number, number, number])[] = [
  [1, 2, 20],
  [2, 1, 13],
  [2, 4, 6],
];

function episodeOf([
  tvmazeId,
  season,
  number,
  title,
  airDate,
]: (typeof THE_OFFICE_FIRST_SEASONS)[number]): CatalogEpisode {
  const parsed = parseCalendarDate(airDate);
  return {
    tvmazeId,
    season,
    number,
    title,
    airDate: parsed.ok ? parsed.value : null,
  };
}

function watchedInOrder(
  episodes: readonly CatalogEpisode[],
  today: CalendarDate,
): readonly DemoViewing[] {
  const watched = episodes.filter(
    (episode) =>
      episode.season < DEMO_LATEST_SEASON ||
      (episode.season === DEMO_LATEST_SEASON &&
        episode.number <= DEMO_LATEST_EPISODE),
  );
  return watched.map((episode, index) => ({
    season: episode.season,
    number: episode.number,
    day: addDays(
      today,
      -Math.floor(
        ((watched.length - 1 - index) * DEMO_VIEWING_DAYS) / watched.length,
      ),
    ),
    audioLanguage: "english",
    subtitles: index < FRENCH_SUBTITLES_VIEWINGS ? "french" : "english",
  }));
}

function rewatches(today: CalendarDate): readonly DemoViewing[] {
  return REWATCHED.map(([season, number, daysAgo]) => ({
    season,
    number,
    day: addDays(today, -daysAgo),
    audioLanguage: "english",
    subtitles: "none",
  }));
}

function demoSeries(today: CalendarDate): DemoSeries {
  const episodes = THE_OFFICE_FIRST_SEASONS.map(episodeOf);
  return {
    tvmazeId: 526,
    name: "The Office",
    premiered: unsafeCalendarDate(2005, 3, 24),
    ended: unsafeCalendarDate(2013, 5, 16),
    network: "NBC",
    tvmazeUrl: "https://www.tvmaze.com/shows/526/the-office",
    episodes,
    viewings: [...watchedInOrder(episodes, today), ...rewatches(today)],
  };
}

function marksEnding(
  lastDay: CalendarDate,
  pages: readonly number[],
  daysApart: number,
): readonly ReadingMark[] {
  return pages.map((page, index) => ({
    day: addDays(lastDay, -(pages.length - 1 - index) * daysApart),
    page,
  }));
}

function demoBooks(today: CalendarDate): readonly DemoBook[] {
  const currentFrenchPage = 214;
  return [
    {
      title: "L'Étranger",
      authors: ["Albert Camus"],
      language: "french",
      pageCount: 194,
      status: "finished",
      finishedOn: addDays(today, -21),
      marks: marksEnding(addDays(today, -21), [38, 81, 120, 162, 194], 2),
    },
    {
      title: "La plus secrète mémoire des hommes",
      authors: ["Mohamed Mbougar Sarr"],
      language: "french",
      pageCount: 448,
      status: "in_progress",
      finishedOn: null,
      marks: [
        ...marksEnding(
          addDays(today, -2),
          [36, 70, 98, 131, 160, currentFrenchPage - DEMO_PAGES_READ_TODAY],
          2,
        ),
        { day: today, page: currentFrenchPage },
      ],
    },
    {
      title: "Atomic Habits",
      authors: ["James Clear"],
      language: "english",
      pageCount: 320,
      status: "finished",
      finishedOn: addDays(today, -40),
      marks: marksEnding(
        addDays(today, -40),
        [44, 92, 130, 171, 215, 262, 320],
        3,
      ),
    },
    {
      title: "Project Hail Mary",
      authors: ["Andy Weir"],
      language: "english",
      pageCount: 476,
      status: "in_progress",
      finishedOn: null,
      marks: marksEnding(addDays(today, -1), [35, 68, 104, 142], 3),
    },
  ];
}

interface DemoVideoSeed extends Omit<DemoVideo, "day"> {
  readonly daysAgo: number;
}

const ENGLISH_LESSONS_CHANNEL = {
  channel: "Brackenmoor English",
  channelId: "UClifeosdemochannel00001",
};

export const DEMO_VIDEOS: readonly DemoVideoSeed[] = [
  {
    ...ENGLISH_LESSONS_CHANNEL,
    youtubeId: "LfOSdemo101",
    title: "Small talk at the coffee machine",
    durationSeconds: 642,
    daysAgo: 9,
  },
  {
    ...ENGLISH_LESSONS_CHANNEL,
    youtubeId: "LfOSdemo102",
    title: "Ten office idioms, explained slowly",
    durationSeconds: 815,
    daysAgo: 4,
  },
  {
    youtubeId: "LfOSdemo103",
    title: "How paper is made, from pulp to ream",
    channel: "Quillfeather History",
    channelId: null,
    durationSeconds: 1338,
    daysAgo: 1,
  },
];

export function demoVideosFrom(
  seeds: readonly DemoVideoSeed[],
  today: CalendarDate,
): readonly DemoVideo[] {
  return seeds.map(({ daysAgo, ...video }) => ({
    ...video,
    day: addDays(today, -daysAgo),
  }));
}

export function generateDemoLearning(today: CalendarDate): DemoLearning {
  return {
    series: demoSeries(today),
    books: demoBooks(today),
    videos: demoVideosFrom(DEMO_VIDEOS, today),
  };
}
