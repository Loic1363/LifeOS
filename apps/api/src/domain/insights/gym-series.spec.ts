import { describe, expect, it } from "vitest";
import { CURL, PUSH_UP } from "../../../test/gym-records.js";
import { addDays, unsafeCalendarDate } from "../calendar/calendar-date.js";
import { type DatedSet, weeklyVolumes } from "../gym/exercise-progress.js";
import { gymVolumeValues } from "./gym-series.js";

const MONDAY = unsafeCalendarDate(2026, 11, 16);
const TWO_WEEKS_AGO = addDays(MONDAY, -14);

function reps(
  day: typeof MONDAY,
  count: number,
  weightKg: number | null = null,
) {
  return { day, reps: count, seconds: null, weightKg } satisfies DatedSet;
}

describe("gymVolumeValues", () => {
  it("starts at the first week with a set and counts later empty weeks as zero", () => {
    const sets = [
      reps(TWO_WEEKS_AGO, 8),
      reps(addDays(TWO_WEEKS_AGO, 2), 8),
      reps(addDays(TWO_WEEKS_AGO, 2), 8),
      reps(MONDAY, 10),
    ];

    expect(gymVolumeValues(PUSH_UP, sets, MONDAY)).toEqual([
      { date: TWO_WEEKS_AGO, value: 24 },
      { date: addDays(MONDAY, -7), value: 0 },
      { date: MONDAY, value: 10 },
    ]);
  });

  it("uses the volume of the weekly chart", () => {
    const sets = [reps(TWO_WEEKS_AGO, 10, 10), reps(MONDAY, 10, 12)];
    const charted = weeklyVolumes(CURL, sets, MONDAY, 3);

    expect(
      gymVolumeValues(CURL, sets, MONDAY).map((week) => week.value),
    ).toEqual(charted.map((week) => week.volume));
  });

  it("reads one year of weeks", () => {
    const sets = [
      reps(addDays(MONDAY, -51 * 7), 8),
      reps(addDays(MONDAY, -52 * 7), 8),
    ];

    expect(gymVolumeValues(PUSH_UP, sets, MONDAY)).toHaveLength(52);
  });

  it("is empty for an exercise never done", () => {
    expect(gymVolumeValues(PUSH_UP, [], MONDAY)).toEqual([]);
  });
});
