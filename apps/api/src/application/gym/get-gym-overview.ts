import {
  type CalendarDate,
  compareCalendarDates,
} from "../../domain/calendar/calendar-date.js";
import { defaultEntryDate } from "../../domain/calendar/entry-date.js";
import {
  isoWeekEnd,
  isoWeekOf,
  isoWeekStart,
} from "../../domain/calendar/iso-week.js";
import { WEEKLY_GYM_SESSIONS_DEFAULT } from "../../domain/goals/goals.js";
import {
  bestSet,
  datedSetsOf,
  latestDay,
  volumeUnitOf,
  weeklyVolumes,
} from "../../domain/gym/exercise-progress.js";
import { sessionsBetween, setsPerDay } from "../../domain/gym/gym-session.js";
import { type Workout, latestFirst } from "../../domain/gym/workout.js";
import type { Clock } from "../clock.js";
import { requirePastOrPresentDate } from "../day-log/day-date.js";
import type { GoalsRepository } from "../goals/goals-repository.js";
import type { GymRepository } from "./gym-repository.js";
import {
  type ExerciseCatalog,
  type ExerciseProgressView,
  type GymOverviewView,
  type GymWeekView,
  loadCatalog,
  routineNamesOf,
  workoutViews,
} from "./gym-views.js";

export const RECENT_WORKOUTS = 10;
export const VOLUME_WEEKS = 12;

function weekView(
  workouts: readonly Workout[],
  date: CalendarDate,
  target: number,
): GymWeekView {
  const week = isoWeekOf(date);
  const from = isoWeekStart(week);
  const to = isoWeekEnd(week);
  return {
    week,
    from,
    to,
    sessions: sessionsBetween(setsPerDay(workouts), from, to),
    target,
  };
}

function progressOf(
  workouts: readonly Workout[],
  catalog: ExerciseCatalog,
  date: CalendarDate,
): readonly ExerciseProgressView[] {
  return [...catalog.values()]
    .flatMap((exercise) => {
      const sets = datedSetsOf(workouts, exercise.id);
      const best = bestSet(exercise, sets);
      const lastDay = latestDay(sets);
      return best === null || lastDay === null
        ? []
        : [
            {
              exercise,
              lastDay,
              bestSet: best,
              volumeUnit: volumeUnitOf(exercise),
              weeks: weeklyVolumes(exercise, sets, date, VOLUME_WEEKS),
            },
          ];
    })
    .sort(
      (left, right) =>
        compareCalendarDates(right.lastDay, left.lastDay) ||
        left.exercise.id - right.exercise.id,
    );
}

export class GetGymOverview {
  constructor(
    private readonly gym: GymRepository,
    private readonly goals: GoalsRepository,
    private readonly clock: Clock,
  ) {}

  async execute(dateText?: string): Promise<GymOverviewView> {
    const date =
      dateText === undefined
        ? defaultEntryDate(this.clock.now())
        : requirePastOrPresentDate(dateText, this.clock);
    const workouts = await this.gym.findWorkoutsUntil(date);
    const routines = await this.gym.listRoutines();
    const goals = await this.goals.load();
    const catalog = await loadCatalog(this.gym);
    return {
      date,
      week: weekView(
        workouts,
        date,
        goals.weeklyGymSessions ?? WEEKLY_GYM_SESSIONS_DEFAULT,
      ),
      recentWorkouts: workoutViews(
        latestFirst(workouts).slice(0, RECENT_WORKOUTS),
        routineNamesOf(routines),
      ),
      exercises: progressOf(workouts, catalog, date),
      catalog,
    };
  }
}
