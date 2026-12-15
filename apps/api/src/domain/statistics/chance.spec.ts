import { describe, expect, it } from "vitest";
import { chanceOfCoefficient, keptDiscoveries } from "./chance.js";

describe("chanceOfCoefficient", () => {
  it("is certain for no link at all and falls with strength and days", () => {
    expect(chanceOfCoefficient(0, 50)).toBeCloseTo(1, 6);
    expect(chanceOfCoefficient(0.3, 50)).toBeGreaterThan(
      chanceOfCoefficient(0.5, 50),
    );
    expect(chanceOfCoefficient(0.3, 50)).toBeGreaterThan(
      chanceOfCoefficient(0.3, 200),
    );
  });

  it("matches the two-sided normal chance, for both directions", () => {
    const freedom = 1.06 * (1.959964 / Math.atanh(0.3)) ** 2;

    expect(chanceOfCoefficient(0.3, freedom)).toBeCloseTo(0.05, 5);
    expect(chanceOfCoefficient(-0.3, freedom)).toBeCloseTo(0.05, 5);
  });
});

describe("keptDiscoveries", () => {
  const findings = (chances: readonly number[]) =>
    chances.map((chance) => ({ chance }));

  it("keeps every finding up to the last one under its own limit", () => {
    expect(
      keptDiscoveries(findings([0.9, 0.001, 0.03, 0.037]), 0.05).map(
        ({ chance }) => chance,
      ),
    ).toEqual([0.001, 0.03, 0.037]);
  });

  it("keeps nothing when many tests explain the best chance", () => {
    const many = Array.from({ length: 100 }, (_, index) => (index + 1) / 100);

    expect(keptDiscoveries(findings(many), 0.05)).toEqual([]);
    expect(keptDiscoveries([], 0.05)).toEqual([]);
  });
});
