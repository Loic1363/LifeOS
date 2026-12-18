import { describe, expect, it } from "vitest";
import { TUESDAY_15_DECEMBER, noise } from "../../../test/statistics-series.js";
import { averageOf } from "../insights/series.js";
import { createSeededRandom } from "../numbers/seeded-random.js";
import { type DailyValues, presentValues } from "./daily-values.js";
import { periodEndingOn, weekdayAt } from "./statistics-period.js";
import { timePatterns, withoutTimePatterns } from "./time-patterns.js";

const DAYS = 60;
const SATURDAY = 6;
const PERIOD = periodEndingOn(TUESDAY_15_DECEMBER, DAYS);

function valuesOf(valueOn: (day: number) => number | null): DailyValues {
  return Array.from({ length: DAYS }, (_, day) => valueOn(day));
}

const isSaturday = (day: number) => weekdayAt(PERIOD, day) === SATURDAY;

describe("timePatterns", () => {
  it("are the level, the slope and six weekdays against the first one", () => {
    const everyDay = Array.from({ length: DAYS }, (_, day) => day);

    expect(timePatterns(PERIOD, everyDay)).toHaveLength(8);
    expect(timePatterns(PERIOD, [0, 7, 14, 21])).toHaveLength(2);
  });
});

describe("withoutTimePatterns", () => {
  it("leaves nothing of a slow trend, of a weekday habit, or of both", () => {
    const patterns = [
      valuesOf((day) => 104 - 0.03 * day),
      valuesOf((day) => (isSaturday(day) ? 4 : 1)),
      valuesOf((day) => 8000 + 20 * day + (isSaturday(day) ? 5000 : 0)),
    ];

    for (const values of patterns) {
      expect(new Set(withoutTimePatterns(PERIOD, values)?.values)).toEqual(
        new Set([0]),
      );
    }
  });

  it("keeps what is left in the unit of the series, around zero", () => {
    const rest = noise(createSeededRandom(5), DAYS);
    const adjusted = withoutTimePatterns(
      PERIOD,
      valuesOf((day) => 70 + 0.2 * day + (day === 30 ? 40 : (rest[day] ?? 0))),
    );
    const values = presentValues(adjusted?.values ?? []);

    expect(averageOf(values)).toBeCloseTo(0, 6);
    expect(values[30]).toBeGreaterThan(30);
    expect(values[30]).toBeLessThan(40);
  });

  it("keeps a missing day missing, and counts the days that stay free", () => {
    const adjusted = withoutTimePatterns(
      PERIOD,
      valuesOf((day) => (day % 10 === 0 ? null : day)),
    );

    expect(adjusted?.values[10]).toBeNull();
    expect(adjusted).toMatchObject({ days: 54, freedom: 46 });
  });

  it("needs two weeks of values", () => {
    const first = (known: number) =>
      withoutTimePatterns(
        PERIOD,
        valuesOf((day) => (day < known ? day : null)),
      );

    expect(first(13)).toBeNull();
    expect(first(14)).not.toBeNull();
  });
});
