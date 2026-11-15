import { describe, expect, it } from "vitest";
import {
  BENCH_PRESS,
  CURL,
  PLANK,
  PUSH_UP,
  holdSet,
  repsSet,
  testWorkout,
} from "../../../test/gym-records.js";
import {
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { formatIsoWeek } from "../calendar/iso-week.js";
import {
  type DatedSet,
  bestSet,
  datedSetsOf,
  latestDay,
  setVolume,
  volumeUnitOf,
  weeklyVolumes,
} from "./exercise-progress.js";

const SUNDAY = unsafeCalendarDate(2026, 11, 15);
const MONDAY = unsafeCalendarDate(2026, 11, 9);

const dated = (
  day: typeof SUNDAY,
  reps: number | null,
  weightKg: number | null = null,
  seconds: number | null = null,
): DatedSet => ({ day, reps, seconds, weightKg });

describe("datedSetsOf", () => {
  it("gathers the sets of one exercise with the day of their workout", () => {
    const workouts = [
      testWorkout(MONDAY, [repsSet(PUSH_UP, 8), repsSet(CURL, 10, 10)]),
      testWorkout(SUNDAY, [repsSet(CURL, 10, 12)]),
    ];

    expect(datedSetsOf(workouts, CURL.id)).toEqual([
      dated(MONDAY, 10, 10),
      dated(SUNDAY, 10, 12),
    ]);
    expect(datedSetsOf(workouts, PLANK.id)).toEqual([]);
  });
});

describe("bestSet", () => {
  it("is none without a set", () => {
    expect(bestSet(CURL, [])).toBeNull();
  });

  it("is the heaviest weight for a weighted exercise", () => {
    expect(
      bestSet(CURL, [
        dated(MONDAY, 12, 10),
        dated(SUNDAY, 8, 12),
        dated(SUNDAY, 10, 10),
      ]),
    ).toEqual(dated(SUNDAY, 8, 12));
  });

  it("is the most repetitions at the heaviest weight", () => {
    expect(
      bestSet(BENCH_PRESS, [
        dated(MONDAY, 5, 60),
        dated(SUNDAY, 6, 60),
        dated(SUNDAY, 10, 50),
      ]),
    ).toEqual(dated(SUNDAY, 6, 60));
  });

  it("is the most repetitions for a bodyweight exercise", () => {
    expect(
      bestSet(PUSH_UP, [dated(MONDAY, 8), dated(SUNDAY, 11), dated(SUNDAY, 9)]),
    ).toEqual(dated(SUNDAY, 11));
  });

  it("is the longest hold for an exercise measured in seconds", () => {
    expect(
      bestSet(PLANK, [
        dated(MONDAY, null, null, 40),
        dated(SUNDAY, null, null, 55),
      ]),
    ).toEqual(dated(SUNDAY, null, null, 55));
  });

  it("keeps the first day a best was reached", () => {
    expect(bestSet(PUSH_UP, [dated(SUNDAY, 11), dated(MONDAY, 11)])).toEqual(
      dated(MONDAY, 11),
    );
  });
});

describe("latestDay", () => {
  it("is the last day an exercise was done, or none", () => {
    expect(latestDay([dated(SUNDAY, 8), dated(MONDAY, 8)])).toEqual(SUNDAY);
    expect(latestDay([])).toBeNull();
  });
});

describe("volume", () => {
  it("is in kilograms for a weighted exercise, both arms counted for the curl", () => {
    expect(volumeUnitOf(CURL)).toBe("kg");
    expect(setVolume(CURL, repsSet(CURL, 10, 10))).toBe(200);
    expect(setVolume(BENCH_PRESS, repsSet(BENCH_PRESS, 5, 60))).toBe(300);
  });

  it("is in repetitions for a bodyweight exercise", () => {
    expect(volumeUnitOf(PUSH_UP)).toBe("reps");
    expect(setVolume(PUSH_UP, repsSet(PUSH_UP, 8))).toBe(8);
  });

  it("is in seconds for a hold", () => {
    expect(volumeUnitOf(PLANK)).toBe("seconds");
    expect(setVolume(PLANK, holdSet(PLANK, 40))).toBe(40);
  });
});

describe("weeklyVolumes", () => {
  const sets = [
    dated(addDays(MONDAY, -7), 10, 10),
    dated(MONDAY, 10, 10),
    dated(MONDAY, 10, 10),
    dated(SUNDAY, 8, 12),
    dated(addDays(SUNDAY, 1), 10, 12),
    dated(addDays(MONDAY, -7 * 12), 10, 8),
  ];

  it("gives twelve ISO weeks ending with the week of the date", () => {
    const weeks = weeklyVolumes(CURL, sets, SUNDAY, 12);

    expect(weeks).toHaveLength(12);
    expect(formatIsoWeek(weeks[0]?.week ?? { year: 0, week: 0 })).toBe(
      "2026-W35",
    );
    expect(formatIsoWeek(weeks[11]?.week ?? { year: 0, week: 0 })).toBe(
      "2026-W46",
    );
    expect(formatCalendarDate(weeks[11]?.from ?? SUNDAY)).toBe("2026-11-09");
    expect(formatCalendarDate(weeks[11]?.to ?? MONDAY)).toBe("2026-11-15");
  });

  it("adds the volume and counts the sets of each week, leaving empty weeks at zero", () => {
    const weeks = weeklyVolumes(CURL, sets, SUNDAY, 12);

    expect(weeks.map((week) => week.volume)).toEqual([
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 200, 592,
    ]);
    expect(weeks.map((week) => week.sets).slice(-2)).toEqual([1, 3]);
  });

  it("leaves out what is outside the weeks, before or after", () => {
    const total = weeklyVolumes(CURL, sets, SUNDAY, 12).reduce(
      (sum, week) => sum + week.volume,
      0,
    );

    expect(total).toBe(792);
  });
});
