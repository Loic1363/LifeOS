import type { CalendarDate } from "../calendar/calendar-date.js";
import type { ExerciseDetails } from "../gym/exercise.js";
import { type DatedSet, weeklyVolumes } from "../gym/exercise-progress.js";
import { HISTORY_WEEKS } from "./insight-thresholds.js";
import { type DatedValue, fromFirstActivePeriod } from "./metric-series.js";

export function gymVolumeValues(
  exercise: ExerciseDetails,
  sets: readonly DatedSet[],
  today: CalendarDate,
): readonly DatedValue[] {
  return fromFirstActivePeriod(
    weeklyVolumes(exercise, sets, today, HISTORY_WEEKS).map((week) => ({
      date: week.from,
      value: week.volume,
    })),
  );
}
