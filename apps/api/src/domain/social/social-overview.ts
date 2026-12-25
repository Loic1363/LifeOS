import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import type { DayLog } from "../day/day-log.js";
import { isCounted } from "../fresh-start/counted-history.js";
import { WEEKLY_OUTINGS_DEFAULT } from "../goals/goals.js";
import { PEOPLE_SEEN_WINDOW_DAYS } from "../people/people-seen.js";
import type { EvolutionScore } from "../score/evolution-score.js";
import {
  type EveningAverages,
  type EveningLength,
  EVENING_RANGES_DAYS,
  type LongestEvening,
  type TimedOutings,
  eveningAverages,
  eveningRanges,
  latestDurations,
  longestEvening,
} from "./evening-times.js";
import {
  type MonthComparison,
  type OutingMatrix,
  monthComparison,
  outingMatrix,
} from "./outing-calendar.js";
import {
  COMPARED_DAYS,
  type OutingDayComparison,
  type ScoredNight,
  type SleepAfterOutings,
  drinksOnOutingDays,
  sleepAfterOutings,
} from "./outing-day-comparisons.js";
import {
  type BusiestWeekday,
  type SocialWeek,
  type WeeklyAverage,
  type WeeksAtGoal,
  averagePerWeek,
  busiestWeekday,
  completedWeeksPeriod,
  outingWeeks,
  weekdayCounts,
  weeksAtGoal,
  weeksAtGoalInARow,
} from "./outing-weeks.js";
import {
  type PersonTally,
  type QuietPerson,
  averageGroupSize,
  newPeopleCount,
  peopleSeenIn,
  quietPeople,
} from "./people-figures.js";
import {
  type DatedScore,
  type SocialScore,
  socialScore,
} from "./social-score.js";
import {
  type DatePeriod,
  type SocialOuting,
  laterDate,
  latestFirst,
  periodEndingOn,
} from "./social-outing.js";

export const WEEKS_SHOWN_MOST = 52;
export const LATEST_OUTINGS_MOST = 5;

export interface SocialScoreSources {
  readonly current: EvolutionScore;
  readonly earlier: EvolutionScore;
  readonly history: readonly DatedScore[];
}

export interface SocialSources {
  readonly date: CalendarDate;
  readonly weeklyGoal: number | null;
  readonly countedFrom: CalendarDate | null;
  readonly firstLoggedDay: CalendarDate | null;
  readonly outings: readonly SocialOuting[];
  readonly days: readonly DayLog[];
  readonly nights: readonly ScoredNight[];
  readonly score: SocialScoreSources;
}

export interface OutingsFigures {
  readonly thisWeek: number;
  readonly weeksAtGoalInARow: number;
  readonly matrix: OutingMatrix;
  readonly month: MonthComparison;
  readonly weeklyAverage: WeeklyAverage;
  readonly busiestWeekday: BusiestWeekday | null;
  readonly weeks: readonly SocialWeek[];
  readonly latest: readonly SocialOuting[];
}

export interface PeopleFigures {
  readonly period: DatePeriod;
  readonly seen: readonly PersonTally[];
  readonly newCount: number;
  readonly quiet: readonly QuietPerson[];
  readonly averageGroup: number | null;
}

export interface EveningFigures {
  readonly period: DatePeriod;
  readonly averages: EveningAverages;
  readonly ranges: TimedOutings;
  readonly rangesPeriod: DatePeriod;
  readonly durations: readonly EveningLength[];
  readonly weekdays: readonly number[];
  readonly weekdaysPeriod: DatePeriod | null;
  readonly comparedPeriod: DatePeriod;
  readonly longest: LongestEvening;
  readonly sleepAfter: SleepAfterOutings;
  readonly drinks: OutingDayComparison;
}

export interface SocialOverview {
  readonly date: CalendarDate;
  readonly weeklyGoal: number;
  readonly outings: OutingsFigures;
  readonly people: PeopleFigures;
  readonly evenings: EveningFigures;
  readonly score: SocialScore & { readonly weeksAtGoal: WeeksAtGoal };
}

function firstCountedDay(
  firstLoggedDay: CalendarDate | null,
  countedFrom: CalendarDate | null,
): CalendarDate | null {
  if (firstLoggedDay === null) {
    return null;
  }
  return countedFrom === null
    ? firstLoggedDay
    : laterDate(firstLoggedDay, countedFrom);
}

function countedBy<T>(
  records: readonly T[],
  dateOf: (record: T) => CalendarDate,
  start: CalendarDate | null,
): readonly T[] {
  return start === null
    ? records
    : records.filter((record) => isCounted(dateOf(record), start));
}

function throughDate(
  outings: readonly SocialOuting[],
  date: CalendarDate,
): readonly SocialOuting[] {
  return outings.filter(
    (outing) => compareCalendarDates(outing.date, date) <= 0,
  );
}

export function socialOverview(sources: SocialSources): SocialOverview {
  const { date, countedFrom } = sources;
  const weeklyGoal = sources.weeklyGoal ?? WEEKLY_OUTINGS_DEFAULT;
  const first = firstCountedDay(sources.firstLoggedDay, countedFrom);
  const everyOuting = throughDate(sources.outings, date);
  const outings = countedBy(everyOuting, (outing) => outing.date, countedFrom);
  const days = countedBy(sources.days, (day) => day.date, countedFrom);
  const nights = countedBy(sources.nights, (night) => night.date, countedFrom);
  const weeks = outingWeeks(outings, first, date);
  const recent = periodEndingOn(date, PEOPLE_SEEN_WINDOW_DAYS);
  const compared = periodEndingOn(date, COMPARED_DAYS);
  const rangesPeriod = periodEndingOn(date, EVENING_RANGES_DAYS);
  const weekdaysPeriod = completedWeeksPeriod(date, first);
  const weekdays = weekdayCounts(outings, weekdaysPeriod);
  return {
    date,
    weeklyGoal,
    outings: {
      thisWeek: weeks.at(-1)?.count ?? 0,
      weeksAtGoalInARow: weeksAtGoalInARow(weeks, weeklyGoal),
      matrix: outingMatrix(outings, first, date),
      month: monthComparison(outings, date, first),
      weeklyAverage: averagePerWeek(weeks),
      busiestWeekday: busiestWeekday(weekdays),
      weeks: weeks.slice(-WEEKS_SHOWN_MOST),
      latest: latestFirst(outings).slice(0, LATEST_OUTINGS_MOST),
    },
    people: {
      period: recent,
      seen: peopleSeenIn(outings, recent),
      newCount: newPeopleCount(everyOuting, recent),
      quiet: quietPeople(everyOuting, date),
      averageGroup: averageGroupSize(outings, recent),
    },
    evenings: {
      period: recent,
      averages: eveningAverages(outings, recent),
      ranges: eveningRanges(outings, rangesPeriod),
      rangesPeriod,
      durations: latestDurations(outings, compared),
      weekdays,
      weekdaysPeriod,
      comparedPeriod: compared,
      longest: longestEvening(outings, compared),
      sleepAfter: sleepAfterOutings(days, nights, compared),
      drinks: drinksOnOutingDays(days, compared),
    },
    score: {
      ...socialScore(
        sources.score.current,
        sources.score.earlier,
        sources.score.history,
        weeks,
        weeklyGoal,
      ),
      weeksAtGoal: weeksAtGoal(weeks, weeklyGoal),
    },
  };
}
