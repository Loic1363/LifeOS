import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import { type DayLog, isLogged } from "../day/day-log.js";
import type {
  GarminActivity,
  GarminDailySummary,
  GarminSleep,
} from "../garmin/garmin-records.js";
import { activityDate } from "../garmin/running-distance.js";
import type { Goals } from "../goals/goals.js";
import type { Exercise } from "../gym/exercise.js";
import { setsPerDay } from "../gym/gym-session.js";
import type { Workout } from "../gym/workout.js";
import { newSenseDays } from "../learning/new-senses.js";
import type { Word } from "../learning/vocabulary.js";
import { settledHomeOccurrences } from "../plans/home-upkeep.js";
import type { PlanTimeline } from "../plans/plan-day.js";
import type { Birthday } from "../profile/birthday.js";
import type { ScoreSources } from "../score/evolution-score.js";
import type { LoggedWeight } from "../weight/logged-weight.js";
import {
  type AchievementHistory,
  type ReadBook,
  type WatchedSeries,
  earliestOf,
} from "./achievements/history.js";
import type { WatchedVideo } from "../learning/english-time.js";
import type { DailyXp } from "./experience.js";
import type { TraitSources } from "./traits/trait-weeks.js";

export interface LifeHistory {
  readonly days: readonly DayLog[];
  readonly sleeps: readonly GarminSleep[];
  readonly summaries: readonly GarminDailySummary[];
  readonly activities: readonly GarminActivity[];
  readonly workouts: readonly Workout[];
  readonly exercises: readonly Exercise[];
  readonly series: readonly WatchedSeries[];
  readonly videos: readonly WatchedVideo[];
  readonly books: readonly ReadBook[];
  readonly words: readonly Word[];
  readonly plans: readonly PlanTimeline[];
  readonly goals: Goals;
  readonly birthday: Birthday | null;
  readonly countedFrom?: CalendarDate | null;
  readonly weightHistory?: readonly LoggedWeight[];
  readonly keptHistory?: LifeHistory;
}

export function weightsOf(history: LifeHistory): readonly LoggedWeight[] {
  return history.days.flatMap((day) =>
    day.weightKg === null
      ? []
      : [
          {
            date: day.date,
            weightKg: day.weightKg,
            estimated: day.weightEstimated,
          },
        ],
  );
}

export function firstCountedDay(history: LifeHistory): CalendarDate | null {
  return history.countedFrom ?? firstDataDay(history);
}

export function firstDataDay(history: LifeHistory): CalendarDate | null {
  return earliestOf([
    ...history.days.filter(isLogged).map((day) => day.date),
    ...history.summaries.map((summary) => summary.date),
    ...history.sleeps.map((sleep) => sleep.date),
    ...history.activities.map(activityDate),
  ]);
}

export function scoreSourcesOf(history: LifeHistory): ScoreSources {
  return {
    days: history.days,
    weights:
      history.weightHistory ??
      history.days.flatMap((day) =>
        day.weightKg === null
          ? []
          : [{ date: day.date, weightKg: day.weightKg }],
      ),
    sleeps: history.sleeps,
    activities: history.activities,
    gymDays: setsPerDay(history.workouts),
    homeOccurrences: settledHomeOccurrences(history.plans),
    learning: {
      viewings: history.series.flatMap((series) => series.viewings),
      videos: history.videos,
      books: history.books.map((book) => book.marks),
      senseDays: newSenseDays(history.words),
    },
    goals: history.goals,
    ...(history.countedFrom == null
      ? {}
      : { weightCountedFrom: history.countedFrom }),
  };
}

export function traitSourcesOf(history: LifeHistory): TraitSources {
  const { weights, gymDays, learning } = scoreSourcesOf(history);
  return {
    days: history.days,
    weights,
    sleeps: history.sleeps,
    summaries: history.summaries,
    activities: history.activities,
    gymDays,
    learning,
    goals: history.goals,
  };
}

export function achievementHistoryOf(
  history: LifeHistory,
  scores: readonly DailyXp[],
  today: CalendarDate,
): AchievementHistory {
  const { countedFrom } = history;
  return {
    today,
    days: history.days,
    sleeps: history.sleeps,
    activities: history.activities,
    workouts: history.workouts,
    exercises: history.exercises,
    series: history.series,
    books: history.books,
    words: history.words,
    plans: history.plans,
    goals: history.goals,
    scores:
      countedFrom == null
        ? scores
        : scores.filter(
            (score) => compareCalendarDates(score.date, countedFrom) >= 0,
          ),
    birthday: history.birthday,
  };
}
