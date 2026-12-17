import { describe, expect, it } from "vitest";
import { noise } from "../../../test/statistics-series.js";
import { createSeededRandom } from "../numbers/seeded-random.js";
import {
  compareGroups,
  differenceBetween,
  inOrderOfSize,
} from "./group-comparison.js";

const HIGHER = [70, 72, 74, 71, 73, 75];
const LOWER = [60, 62, 61, 63, 59, 64];
const CLOSE = [69, 75, 71, 74, 70, 73];

describe("differenceBetween", () => {
  it("is the difference of the averages, inside its interval", () => {
    const difference = differenceBetween(HIGHER, LOWER);

    expect(difference).toMatchObject({ value: 11, clear: true });
    expect(difference?.low).toBeGreaterThan(8);
    expect(difference?.low).toBeLessThan(11);
    expect(difference?.high).toBeGreaterThan(11);
    expect(difference?.high).toBeLessThan(14);
  });

  it("gives the same interval every time, whatever was computed before", () => {
    const first = differenceBetween(HIGHER, CLOSE);
    differenceBetween(LOWER, CLOSE);

    expect(differenceBetween(HIGHER, CLOSE)).toEqual(first);
  });

  it("is not clear when its interval crosses zero", () => {
    const difference = differenceBetween(HIGHER, CLOSE);

    expect(difference?.clear).toBe(false);
    expect(difference?.low).toBeLessThan(0);
    expect(difference?.high).toBeGreaterThan(0);
  });

  it("is not clear between groups that hold one same value", () => {
    const same = differenceBetween(
      Array.from({ length: 7 }, () => 0.1),
      Array.from({ length: 12 }, () => 0.1),
    );

    expect(same).toEqual({ value: 0, low: 0, high: 0, clear: false });
  });

  it("holds the true difference about nine times in ten", () => {
    const trials = 300;
    const held = Array.from({ length: trials }, (_, seed) => {
      const random = createSeededRandom(seed + 1);
      const one = noise(random, 30).map((value) => value + 1);
      const difference = differenceBetween(one, noise(random, 30));
      return difference !== null && difference.low <= 1 && difference.high >= 1;
    }).filter(Boolean).length;

    expect(held / trials).toBeGreaterThan(0.85);
    expect(held / trials).toBeLessThan(0.95);
  });
});

describe("compareGroups", () => {
  it("compares from five days on each side", () => {
    expect(
      compareGroups(HIGHER.slice(0, 5), LOWER.slice(0, 5)).difference,
    ).not.toBeNull();
  });

  it("only counts the days while one side has fewer than five", () => {
    expect(compareGroups(HIGHER.slice(0, 4), LOWER)).toEqual({
      one: { average: null, days: 4 },
      other: { average: 61.5, days: 6 },
      difference: null,
    });
    expect(compareGroups([], LOWER).difference).toBeNull();
  });
});

describe("inOrderOfSize", () => {
  it("puts clear lines first, uncertain ones after, then those without enough days", () => {
    const line = (name: string, value: number | null, clear = true) => ({
      name,
      difference:
        value === null ? null : { value, low: value, high: value, clear },
    });
    const ordered = inOrderOfSize(
      [
        line("few days", null),
        line("large but uncertain", 20, false),
        line("small", 2),
        line("large", -9),
      ],
      ({ difference }) => Math.abs(difference?.value ?? 0),
    );

    expect(ordered.map(({ name }) => name)).toEqual([
      "large",
      "small",
      "large but uncertain",
      "few days",
    ]);
  });
});
