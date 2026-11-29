import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  isoWeekOf,
  isoWeekStart,
  isoWeekday,
} from "../calendar/iso-week.js";
import {
  type OccurrenceState,
  type PlanOccurrence,
  type SettledOccurrence,
  byDueDate,
  settledOccurrences,
  wasPostponed,
} from "./occurrence.js";
import type { PlanTimeline } from "./plan-day.js";
import { type PlanStreak, streakOf } from "./plan-streak.js";
import { type DateSpan, isWithinSpan } from "./rhythm-dates.js";

export const STATISTICS_WEEKS = [4, 12, 26, 52] as const;
export const STATISTICS_WEEKS_DEFAULT = 12;
export const GOAL_PERIODS_SHOWN = 12;

export interface OutcomeCounts {
  readonly done: number;
  readonly declined: number;
  readonly missed: number;
  readonly postponed: number;
}

export interface OutcomeRates {
  readonly success: number | null;
  readonly declined: number | null;
  readonly missed: number | null;
}

export interface WeekdayKeeping {
  readonly weekday: number;
  readonly done: number;
  readonly settled: number;
}

export interface WeekOutcomes extends OutcomeCounts {
  readonly weekStart: CalendarDate;
}

export interface GoalPeriodResult {
  readonly periodStart: CalendarDate;
  readonly periodEnd: CalendarDate;
  readonly amount: number;
  readonly target: number;
  readonly state: OccurrenceState;
}

export interface PlanFigures {
  readonly counts: OutcomeCounts;
  readonly rates: OutcomeRates;
  readonly streak: PlanStreak;
  readonly periods: readonly GoalPeriodResult[];
}

export interface OverallFigures {
  readonly counts: OutcomeCounts;
  readonly rates: OutcomeRates;
  readonly bestStreak: number;
  readonly weekdays: readonly WeekdayKeeping[];
  readonly weeks: readonly WeekOutcomes[];
}

const NO_OUTCOME: OutcomeCounts = {
  done: 0,
  declined: 0,
  missed: 0,
  postponed: 0,
};

export function statisticsSpan(today: CalendarDate, weeks: number): DateSpan {
  const thisMonday = isoWeekStart(isoWeekOf(today));
  return {
    from: addDays(thisMonday, -(weeks - 1) * DAYS_PER_WEEK),
    to: today,
  };
}

export function settledWithin(
  timeline: readonly PlanOccurrence[],
  span: DateSpan,
): readonly SettledOccurrence[] {
  return settledOccurrences(timeline).filter((occurrence) =>
    isWithinSpan(occurrence.settledOn, span),
  );
}

export function countOutcomes(
  settled: readonly SettledOccurrence[],
): OutcomeCounts {
  return settled.reduce<OutcomeCounts>(
    (counts, occurrence) => ({
      ...counts,
      [occurrence.state]: counts[occurrence.state] + 1,
      postponed: counts.postponed + (wasPostponed(occurrence) ? 1 : 0),
    }),
    NO_OUTCOME,
  );
}

export function settledCount(counts: OutcomeCounts): number {
  return counts.done + counts.declined + counts.missed;
}

export function ratesOf(counts: OutcomeCounts): OutcomeRates {
  const settled = settledCount(counts);
  if (settled === 0) {
    return { success: null, declined: null, missed: null };
  }
  return {
    success: counts.done / settled,
    declined: counts.declined / settled,
    missed: counts.missed / settled,
  };
}

export function weekdayKeeping(
  settled: readonly SettledOccurrence[],
): readonly WeekdayKeeping[] {
  const scheduled = settled.filter(
    (occurrence) => occurrence.snapshot.goal === null,
  );
  return Array.from({ length: DAYS_PER_WEEK }, (_, index) => {
    const weekday = index + 1;
    const onTheDay = scheduled.filter(
      (occurrence) => isoWeekday(occurrence.plannedOn) === weekday,
    );
    return {
      weekday,
      done: onTheDay.filter((occurrence) => occurrence.state === "done").length,
      settled: onTheDay.length,
    };
  });
}

export function weeklyOutcomes(
  settled: readonly SettledOccurrence[],
  span: DateSpan,
): readonly WeekOutcomes[] {
  const weeks: WeekOutcomes[] = [];
  for (
    let weekStart = isoWeekStart(isoWeekOf(span.from));
    compareCalendarDates(weekStart, span.to) <= 0;
    weekStart = addDays(weekStart, DAYS_PER_WEEK)
  ) {
    const week = { from: weekStart, to: addDays(weekStart, DAYS_PER_WEEK - 1) };
    weeks.push({
      weekStart,
      ...countOutcomes(
        settled.filter((occurrence) =>
          isWithinSpan(occurrence.settledOn, week),
        ),
      ),
    });
  }
  return weeks;
}

export function goalPeriods(
  timeline: readonly PlanOccurrence[],
  today: CalendarDate,
): readonly GoalPeriodResult[] {
  return [...timeline]
    .sort(byDueDate)
    .flatMap((occurrence) => {
      const { goal } = occurrence.snapshot;
      return goal === null ||
        compareCalendarDates(occurrence.windowStart, today) > 0
        ? []
        : [
            {
              periodStart: occurrence.windowStart,
              periodEnd: occurrence.dueOn,
              amount: occurrence.amount ?? 0,
              target: goal.amount,
              state: occurrence.state,
            },
          ];
    })
    .slice(-GOAL_PERIODS_SHOWN);
}

export function planFigures(
  timeline: readonly PlanOccurrence[],
  span: DateSpan,
  today: CalendarDate,
): PlanFigures {
  const counts = countOutcomes(settledWithin(timeline, span));
  return {
    counts,
    rates: ratesOf(counts),
    streak: streakOf(timeline),
    periods: goalPeriods(timeline, today),
  };
}

export function overallFigures(
  timelines: readonly PlanTimeline[],
  span: DateSpan,
): OverallFigures {
  const settled = timelines.flatMap(({ timeline }) =>
    settledWithin(timeline, span),
  );
  const counts = countOutcomes(settled);
  return {
    counts,
    rates: ratesOf(counts),
    bestStreak: Math.max(
      0,
      ...timelines.map(({ timeline }) => streakOf(timeline).best),
    ),
    weekdays: weekdayKeeping(settled),
    weeks: weeklyOutcomes(settled, span),
  };
}

export function bestWeekday(
  weekdays: readonly WeekdayKeeping[],
): WeekdayKeeping | null {
  return weekdays
    .filter((day) => day.settled > 0)
    .reduce<WeekdayKeeping | null>(
      (best, day) =>
        best === null || day.done / day.settled > best.done / best.settled
          ? day
          : best,
      null,
    );
}
