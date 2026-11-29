import {
  type CalendarDate,
  compareCalendarDates,
  formatCalendarDate,
} from "../../calendar/calendar-date.js";
import { isoWeekOf, isoWeekStart } from "../../calendar/iso-week.js";
import type { DayLog } from "../../day/day-log.js";
import type {
  GarminActivity,
  GarminSleep,
} from "../../garmin/garmin-records.js";
import { activityDate } from "../../garmin/running-distance.js";
import { isRun } from "../../garmin/runs.js";
import type { Goals } from "../../goals/goals.js";
import type { Exercise } from "../../gym/exercise.js";
import type { Workout } from "../../gym/workout.js";
import type { Episode } from "../../learning/episodes.js";
import type {
  LearningLanguage,
  LearningStatus,
} from "../../learning/learning-values.js";
import type { ReadingMark } from "../../learning/reading-progress.js";
import type { Viewing } from "../../learning/viewings.js";
import type { Word } from "../../learning/vocabulary.js";
import type { PlanTimeline } from "../../plans/plan-day.js";
import type { Birthday } from "../../profile/birthday.js";
import type { DailyXp } from "../experience.js";

export interface WatchedSeries {
  readonly id: number;
  readonly episodes: readonly Pick<Episode, "id" | "season">[];
  readonly viewings: readonly Viewing[];
}

export interface ReadBook {
  readonly id: number;
  readonly language: LearningLanguage;
  readonly pageCount: number | null;
  readonly status: LearningStatus;
  readonly finishedOn: CalendarDate | null;
  readonly marks: readonly ReadingMark[];
}

export interface AchievementHistory {
  readonly today: CalendarDate;
  readonly days: readonly DayLog[];
  readonly sleeps: readonly GarminSleep[];
  readonly activities: readonly GarminActivity[];
  readonly workouts: readonly Workout[];
  readonly exercises: readonly Exercise[];
  readonly series: readonly WatchedSeries[];
  readonly books: readonly ReadBook[];
  readonly words: readonly Word[];
  readonly plans: readonly PlanTimeline[];
  readonly goals: Goals;
  readonly scores: readonly DailyXp[];
  readonly birthday: Birthday | null;
}

export interface DatedRun {
  readonly date: CalendarDate;
  readonly run: GarminActivity;
}

export function runsOf(history: AchievementHistory): readonly DatedRun[] {
  return history.activities
    .filter((activity) => isRun(activity.typeKey))
    .map((run) => ({ date: activityDate(run), run }));
}

export function weekKey(date: CalendarDate): string {
  return formatCalendarDate(isoWeekStart(isoWeekOf(date)));
}

export function monthKey(date: CalendarDate): string {
  return formatCalendarDate(date).slice(0, "YYYY-MM".length);
}

export function earliestOf(
  dates: readonly CalendarDate[],
): CalendarDate | null {
  return dates.reduce<CalendarDate | null>(
    (earliest, date) =>
      earliest === null || compareCalendarDates(date, earliest) < 0
        ? date
        : earliest,
    null,
  );
}

export function latestOf(dates: readonly CalendarDate[]): CalendarDate | null {
  return dates.reduce<CalendarDate | null>(
    (latest, date) =>
      latest === null || compareCalendarDates(date, latest) > 0 ? date : latest,
    null,
  );
}
