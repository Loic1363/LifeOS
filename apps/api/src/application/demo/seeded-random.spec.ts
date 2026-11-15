import { describe, expect, it } from "vitest";
import { createSeededRandom } from "./seeded-random.js";

function draws(seed: number, count: number): number[] {
  const random = createSeededRandom(seed);
  return Array.from({ length: count }, () => random.next());
}

describe("createSeededRandom", () => {
  it("repeats the same sequence for the same seed", () => {
    expect(draws(42, 20)).toEqual(draws(42, 20));
  });

  it("gives another sequence for another seed", () => {
    expect(draws(42, 20)).not.toEqual(draws(43, 20));
  });

  it("draws numbers from 0 inclusive to 1 exclusive", () => {
    for (const value of draws(7, 1000)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("draws every integer of an inclusive range, and nothing outside it", () => {
    const random = createSeededRandom(1);
    const seen = new Set<number>();
    for (let draw = 0; draw < 500; draw += 1) {
      seen.add(random.integer(4, 10));
    }
    expect([...seen].sort((left, right) => left - right)).toEqual([
      4, 5, 6, 7, 8, 9, 10,
    ]);
  });

  it("draws decimals inside a range", () => {
    const random = createSeededRandom(3);
    for (let draw = 0; draw < 500; draw += 1) {
      const value = random.between(-0.4, 0.4);
      expect(value).toBeGreaterThanOrEqual(-0.4);
      expect(value).toBeLessThan(0.4);
    }
  });

  it("answers a chance about as often as its probability", () => {
    const random = createSeededRandom(5);
    let hits = 0;
    for (let draw = 0; draw < 10_000; draw += 1) {
      hits += random.chance(0.3) ? 1 : 0;
    }
    expect(hits / 10_000).toBeGreaterThan(0.28);
    expect(hits / 10_000).toBeLessThan(0.32);
    expect(createSeededRandom(5).chance(0)).toBe(false);
    expect(createSeededRandom(5).chance(1)).toBe(true);
  });

  it("picks among the given choices and refuses an empty list", () => {
    const random = createSeededRandom(9);
    const seen = new Set<string>();
    for (let draw = 0; draw < 100; draw += 1) {
      seen.add(random.pick(["a", "b", "c"]));
    }
    expect([...seen].sort()).toEqual(["a", "b", "c"]);
    expect(() => random.pick([])).toThrow("pick needs at least one choice");
  });
});
