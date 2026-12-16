import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import {
  type IsoWeek,
  isoWeekEnd,
  isoWeekStart,
} from "../calendar/iso-week.js";
import type { DayLog } from "../day/day-log.js";
import { alcoholicDrinks } from "../day/day-totals.js";
import { isAlcoholFree } from "../day/drink-statistics.js";
import type { GarminActivity } from "../garmin/garmin-records.js";
import { runningTotal } from "../garmin/running-distance.js";
import { type DaySets, sessionsBetween } from "../gym/gym-session.js";
import {
  type EpisodeViewing,
  type WatchedVideo,
  englishViewings,
  episodesWorthOf,
} from "../learning/english-time.js";
import {
  type ReadingMark,
  withPagesRead,
} from "../learning/reading-progress.js";
import { roundTo } from "../numbers/rounding.js";
import {
  type Goals,
  WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT,
  WEEKLY_DRINK_LIMIT_DEFAULT,
  WEEKLY_ENGLISH_EPISODES_DEFAULT,
  WEEKLY_GYM_SESSIONS_DEFAULT,
  WEEKLY_PAGES_READ_DEFAULT,
} from "./goals.js";

export const WEEKLY_TARGET_KEYS = [
  "gym",
  "englishEpisodes",
  "reading",
  "alcoholFreeDays",
  "running",
] as const;

export type WeeklyTargetKey = (typeof WEEKLY_TARGET_KEYS)[number];

export interface WeeklyTarget {
  readonly key: WeeklyTargetKey;
  readonly amount: number;
  readonly target: number;
}

export interface WeeklyDrinks {
  readonly count: number;
  readonly limit: number;
}

export interface WeeklyTargets {
  readonly week: IsoWeek;
  readonly from: CalendarDate;
  readonly to: CalendarDate;
  readonly through: CalendarDate;
  readonly targets: readonly WeeklyTarget[];
  readonly drinks: WeeklyDrinks;
}

export interface WeeklyTargetsInput {
  readonly week: IsoWeek;
  readonly through: CalendarDate;
  readonly countedFrom?: CalendarDate;
  readonly goals: Goals;
  readonly days: readonly DayLog[];
  readonly gymDays: readonly DaySets[];
  readonly viewings: readonly EpisodeViewing[];
  readonly videos: readonly WatchedVideo[];
  readonly books: readonly (readonly ReadingMark[])[];
  readonly activities: readonly GarminActivity[];
}

const METRES_PER_KILOMETRE = 1000;
const KILOMETRE_DECIMALS = 1;

interface Span {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

function holds(span: Span, date: CalendarDate): boolean {
  return (
    compareCalendarDates(span.from, date) <= 0 &&
    compareCalendarDates(date, span.to) <= 0
  );
}

export function wholeEnglishEpisodes(
  viewings: readonly EpisodeViewing[],
  videos: readonly WatchedVideo[],
  span: Span,
): number {
  const episodes = englishViewings(viewings).filter((viewing) =>
    holds(span, viewing.day),
  ).length;
  const videoEpisodes = videos
    .filter((video) => holds(span, video.day))
    .reduce(
      (total, video) => total + episodesWorthOf(video.durationSeconds),
      0,
    );
  return Math.floor(episodes + videoEpisodes);
}

export function pagesReadIn(
  books: readonly (readonly ReadingMark[])[],
  span: Span,
): number {
  return books
    .flatMap((marks) => withPagesRead(marks))
    .filter((entry) => holds(span, entry.day))
    .reduce((total, entry) => total + entry.pagesRead, 0);
}

function runningKilometres(
  activities: readonly GarminActivity[],
  span: Span,
): number {
  return roundTo(
    runningTotal(activities, span.from, span.to).distanceM /
      METRES_PER_KILOMETRE,
    KILOMETRE_DECIMALS,
  );
}

function runningTarget(
  goals: Goals,
  activities: readonly GarminActivity[],
  span: Span,
): readonly WeeklyTarget[] {
  const goalKm = goals.weeklyRunningKm;
  return goalKm === null || goalKm <= 0
    ? []
    : [
        {
          key: "running",
          amount: runningKilometres(activities, span),
          target: goalKm,
        },
      ];
}

function latestOf(first: CalendarDate, second: CalendarDate): CalendarDate {
  return compareCalendarDates(first, second) < 0 ? second : first;
}

export function weeklyTargets(input: WeeklyTargetsInput): WeeklyTargets {
  const { week, through, goals } = input;
  const from = isoWeekStart(week);
  const to = isoWeekEnd(week);
  const span: Span = {
    from: latestOf(from, input.countedFrom ?? from),
    to: through,
  };
  const days = input.days.filter((day) => holds(span, day.date));
  return {
    week,
    from,
    to,
    through,
    targets: [
      {
        key: "gym",
        amount: sessionsBetween(input.gymDays, span.from, through),
        target: goals.weeklyGymSessions ?? WEEKLY_GYM_SESSIONS_DEFAULT,
      },
      {
        key: "englishEpisodes",
        amount: wholeEnglishEpisodes(input.viewings, input.videos, span),
        target: goals.weeklyEnglishEpisodes ?? WEEKLY_ENGLISH_EPISODES_DEFAULT,
      },
      {
        key: "reading",
        amount: pagesReadIn(input.books, span),
        target: goals.weeklyPagesRead ?? WEEKLY_PAGES_READ_DEFAULT,
      },
      {
        key: "alcoholFreeDays",
        amount: days.filter(isAlcoholFree).length,
        target: goals.weeklyAlcoholFreeDays ?? WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT,
      },
      ...runningTarget(goals, input.activities, span),
    ],
    drinks: {
      count: days.reduce(
        (total, day) => total + alcoholicDrinks(day.drinks),
        0,
      ),
      limit: goals.weeklyDrinkLimit ?? WEEKLY_DRINK_LIMIT_DEFAULT,
    },
  };
}
