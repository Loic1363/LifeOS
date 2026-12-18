import { describe, expect, it } from "vitest";
import { TUESDAY_15_DECEMBER, noise } from "../../../test/statistics-series.js";
import { createSeededRandom } from "../numbers/seeded-random.js";
import {
  type TestedDifference,
  adjustedSeries,
  compareDays,
  protectedLines,
  protectionOver,
  testedDifference,
} from "./adjusted-comparison.js";
import { periodEndingOn } from "./statistics-period.js";
import { COMPARISON_RESAMPLES } from "./statistics-thresholds.js";

const HIGHER = [70, 72, 74, 71, 73, 75];
const LOWER = [60, 62, 61, 63, 59, 64];
const CLOSE = [69, 75, 71, 74, 70, 73];

function tested(chance: number, clear = true): TestedDifference {
  return { value: 3, low: 1, high: 5, clear, chance };
}

describe("testedDifference", () => {
  it("is the difference of the averages, in the middle of its interval", () => {
    const { value, low, high, clear, chance } = testedDifference(HIGHER, LOWER);

    expect(value).toBe(11);
    expect(clear).toBe(true);
    expect(value - low).toBeCloseTo(high - value, 6);
    expect(chance).toBeLessThan(0.01);
  });

  it("gives the same interval every time, whatever was computed before", () => {
    const first = testedDifference(HIGHER, CLOSE);
    testedDifference(LOWER, CLOSE);

    expect(testedDifference(HIGHER, CLOSE)).toEqual(first);
  });

  it("is not clear when its interval crosses zero", () => {
    const { low, high, clear, chance } = testedDifference(HIGHER, CLOSE);

    expect(clear).toBe(false);
    expect(low).toBeLessThan(0);
    expect(high).toBeGreaterThan(0);
    expect(chance).toBeGreaterThan(0.05);
  });

  it("is never clear between groups that hold nothing but zero", () => {
    expect(testedDifference([0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0])).toEqual({
      value: 0,
      low: 0,
      high: 0,
      clear: false,
      chance: 1,
    });
  });

  it("stays finite when most draws hold one same value", () => {
    const { low, high } = testedDifference([0, 0, 0, 0, 1], [0, 0, 0, 0, 0]);

    expect(Number.isFinite(low)).toBe(true);
    expect(Number.isFinite(high)).toBe(true);
  });

  it("holds the true difference about nineteen times in twenty, even from six days", () => {
    const trials = 400;
    const held = Array.from({ length: trials }, (_, seed) => {
      const random = createSeededRandom(seed + 1);
      const one = noise(random, 6).map((value) => value + 1);
      const { low, high } = testedDifference(one, noise(random, 30));
      return low <= 1 && high >= 1;
    }).filter(Boolean).length;

    expect(held / trials).toBeGreaterThan(0.92);
    expect(held / trials).toBeLessThan(0.98);
  });

  it("never gives a chance of zero", () => {
    const far = testedDifference(
      HIGHER.map((value) => value * 100),
      LOWER,
    );

    expect(far.chance).toBe(1 / (COMPARISON_RESAMPLES + 1));
  });
});

describe("compareDays", () => {
  const DAYS = 70;
  const PERIOD = periodEndingOn(TUESDAY_15_DECEMBER, DAYS);
  const positions = Array.from({ length: DAYS }, (_, day) => day);

  it("keeps plain averages beside a difference without the slow trend", () => {
    const rest = noise(createSeededRandom(9), DAYS);
    const rising = positions.map((day) => 50 + day + (rest[day] ?? 0));
    const { one, other, difference } = compareDays(
      adjustedSeries(PERIOD, rising),
      positions.slice(40),
      positions.slice(0, 40),
    );

    expect((one.average ?? 0) - (other.average ?? 0)).toBeCloseTo(35, 0);
    expect(Math.abs(difference?.value ?? 99)).toBeLessThan(1);
    expect(difference?.clear).toBe(false);
  });

  it("leaves out missing values and days outside the period", () => {
    const values = positions.map((day) => (day === 3 ? null : day % 5));

    expect(
      compareDays(adjustedSeries(PERIOD, values), [-1, 0, 1, 2, 3, 70], [4, 5]),
    ).toMatchObject({
      one: { average: null, days: 3 },
      other: { average: null, days: 2 },
      difference: null,
    });
  });

  it("waits for two weeks of values", () => {
    const known = (days: number) =>
      adjustedSeries(
        PERIOD,
        positions.map((day) => (day < days ? day % 4 : null)),
      );
    const groups = [positions.slice(0, 6), positions.slice(6)] as const;

    expect(compareDays(known(13), ...groups)).toMatchObject({
      one: { days: 6 },
      other: { days: 7 },
      difference: null,
    });
    expect(compareDays(known(14), ...groups).difference).not.toBeNull();
  });

  it("gives a wider interval when neighbouring days resemble each other", () => {
    const rest = noise(createSeededRandom(4), DAYS);
    const slow = positions.map((day) => Math.sin(day / 4));
    const inBlocks = positions.filter((day) => Math.floor(day / 7) % 2 === 0);
    const others = positions.filter((day) => !inBlocks.includes(day));
    const widthOf = (values: readonly number[]) => {
      const { difference } = compareDays(
        adjustedSeries(PERIOD, values),
        inBlocks,
        others,
      );
      return (difference?.high ?? 0) - (difference?.low ?? 0);
    };
    const scattered = [...slow]
      .map((value, day) => ({ value, order: rest[day] ?? 0 }))
      .sort((left, right) => left.order - right.order)
      .map(({ value }) => value);

    expect(widthOf(slow)).toBeGreaterThan(1.3 * widthOf(scattered));
  });
});

describe("the protection over the lines shown together", () => {
  it("asks more of one line among many than of a line alone", () => {
    const line = { name: "the line", difference: tested(0.03) };
    const others = Array.from({ length: 9 }, () => ({
      name: "another",
      difference: tested(0.6, false),
    }));

    expect(protectedLines([line])[0]?.difference?.clear).toBe(true);
    expect(protectedLines([line, ...others])[0]?.difference?.clear).toBe(false);
  });

  it("only counts the lines that could be compared", () => {
    const [first] = protectedLines([
      { difference: tested(0.03) },
      ...Array.from({ length: 9 }, () => ({ difference: null })),
    ]);

    expect(first?.difference?.clear).toBe(true);
  });

  it("never makes a line clear when its own interval crosses zero", () => {
    const crossing = tested(0.06, false);
    const [last] = protectedLines([
      { difference: crossing },
      { difference: tested(0.001) },
    ]);

    expect(last?.difference?.clear).toBe(false);
  });

  it("keeps the interval of a line it refuses, and drops the chance", () => {
    const refused = tested(0.04);
    const protectedOne = protectionOver([
      refused,
      ...Array.from({ length: 9 }, () => tested(0.9, false)),
    ]);

    expect(protectedOne(refused)).toEqual({
      value: 3,
      low: 1,
      high: 5,
      clear: false,
    });
    expect(protectedOne(null)).toBeNull();
  });
});
