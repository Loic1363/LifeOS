import {
  type CalendarDate,
  addDays,
  compareCalendarDates,
} from "../../calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  isoWeekEnd,
  isoWeekOf,
  isoWeekStart,
} from "../../calendar/iso-week.js";
import type { DayLog } from "../../day/day-log.js";
import type {
  GarminActivity,
  GarminDailySummary,
  GarminSleep,
} from "../../garmin/garmin-records.js";
import type { Goals } from "../../goals/goals.js";
import type { DaySets } from "../../gym/gym-session.js";
import type { LoggedWeight } from "../../weight/logged-weight.js";
import { activityReading } from "./activity-trait.js";
import { gymReading } from "./gym-trait.js";
import { type LearningActivity, learningReading } from "./learning-trait.js";
import { sleepReading } from "./sleep-trait.js";
import { socialReading } from "./social-trait.js";
import {
  TRAITS,
  TRAIT_STATE_WITHOUT_HISTORY,
  type TraitKey,
  type TraitReading,
  oneStepToward,
  stateReached,
} from "./trait.js";
import { weightReading } from "./weight-trait.js";

export interface TraitSources {
  readonly days: readonly DayLog[];
  readonly weights: readonly LoggedWeight[];
  readonly sleeps: readonly GarminSleep[];
  readonly summaries: readonly GarminDailySummary[];
  readonly activities: readonly GarminActivity[];
  readonly gymDays: readonly DaySets[];
  readonly learning: LearningActivity;
  readonly goals: Goals;
}

export interface TraitWeek {
  readonly weekStart: CalendarDate;
  readonly trait: TraitKey;
  readonly state: number;
  readonly reading: TraitReading;
}

function weekStartOf(date: CalendarDate): CalendarDate {
  return isoWeekStart(isoWeekOf(date));
}

export function firstCompleteWeekStart(
  firstDataDay: CalendarDate,
): CalendarDate {
  const start = weekStartOf(firstDataDay);
  return compareCalendarDates(start, firstDataDay) === 0
    ? start
    : addDays(start, DAYS_PER_WEEK);
}

export function lastEndedWeekStart(today: CalendarDate): CalendarDate {
  return addDays(weekStartOf(today), -DAYS_PER_WEEK);
}

export function weeksToEvaluate(
  lastEvaluated: CalendarDate | null,
  firstDataDay: CalendarDate | null,
  today: CalendarDate,
): readonly CalendarDate[] {
  const first =
    lastEvaluated !== null
      ? addDays(lastEvaluated, DAYS_PER_WEEK)
      : firstDataDay === null
        ? null
        : firstCompleteWeekStart(firstDataDay);
  if (first === null) {
    return [];
  }
  const last = lastEndedWeekStart(today);
  const weeks: CalendarDate[] = [];
  for (
    let week = first;
    compareCalendarDates(week, last) <= 0;
    week = addDays(week, DAYS_PER_WEEK)
  ) {
    weeks.push(week);
  }
  return weeks;
}

export function traitReading(
  trait: TraitKey,
  sources: TraitSources,
  weekEnd: CalendarDate,
): TraitReading {
  const { goals } = sources;
  switch (trait) {
    case "sleep":
      return sleepReading(sources.sleeps, weekEnd);
    case "weight":
      return weightReading(sources.weights, goals, weekEnd);
    case "activity":
      return activityReading(
        sources.summaries,
        sources.activities,
        goals.weeklyRunningKm,
        weekEnd,
      );
    case "social":
      return socialReading(sources.days, goals.weeklyOutings, weekEnd);
    case "gym":
      return gymReading(
        sources.gymDays,
        sources.days,
        goals.weeklyGymSessions,
        weekEnd,
      );
    case "learning":
      return learningReading(sources.learning, sources.days, weekEnd);
  }
}

function latestOf(
  trait: TraitKey,
  earlier: readonly TraitWeek[],
): TraitWeek | null {
  return earlier
    .filter((week) => week.trait === trait)
    .reduce<TraitWeek | null>(
      (latest, week) =>
        latest === null ||
        compareCalendarDates(week.weekStart, latest.weekStart) > 0
          ? week
          : latest,
      null,
    );
}

export function stateAfter(
  trait: TraitKey,
  reading: TraitReading,
  earlier: readonly TraitWeek[],
): number {
  const previous = latestOf(trait, earlier);
  if (reading.kind !== "measured") {
    return previous?.state ?? TRAIT_STATE_WITHOUT_HISTORY[trait];
  }
  const reached = stateReached(trait, reading);
  const measuredBefore = earlier.some(
    (week) => week.trait === trait && week.reading.kind === "measured",
  );
  return previous !== null && measuredBefore
    ? oneStepToward(previous.state, reached)
    : reached;
}

export function evaluateWeek(
  sources: TraitSources,
  weekStart: CalendarDate,
  earlier: readonly TraitWeek[],
): readonly TraitWeek[] {
  const weekEnd = isoWeekEnd(isoWeekOf(weekStart));
  return TRAITS.map((trait) => {
    const reading = traitReading(trait, sources, weekEnd);
    return {
      weekStart,
      trait,
      state: stateAfter(trait, reading, earlier),
      reading,
    };
  });
}

export function evaluateWeeks(
  sources: TraitSources,
  weekStarts: readonly CalendarDate[],
  earlier: readonly TraitWeek[],
): readonly TraitWeek[] {
  const evaluated: TraitWeek[] = [];
  for (const weekStart of weekStarts) {
    evaluated.push(
      ...evaluateWeek(sources, weekStart, [...earlier, ...evaluated]),
    );
  }
  return evaluated;
}

export function latestStates(
  weeks: readonly TraitWeek[],
): readonly TraitWeek[] {
  return TRAITS.flatMap((trait) => {
    const latest = latestOf(trait, weeks);
    return latest === null ? [] : [latest];
  });
}
