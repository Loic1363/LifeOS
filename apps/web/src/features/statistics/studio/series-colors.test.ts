import { STATISTICS_SERIES } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { seriesColorOf, seriesToneOf } from "./series-colors";

describe("the color of a series on Studio Insights", () => {
  it("gives every series the token of its area in the sidebar", () => {
    expect(seriesColorOf("sleepScore")).toBe("var(--color-area-sleep-accent)");
    expect(seriesColorOf("alcoholicDrinks")).toBe(
      "var(--color-area-drinks-accent)",
    );
    expect(seriesColorOf("weight")).toBe("var(--color-area-body-accent)");
    expect(seriesColorOf("steps")).toBe("var(--color-area-activity-accent)");
    expect(seriesColorOf("restingHeartRate")).toBe(
      "var(--color-area-heart-accent)",
    );
    expect(seriesColorOf("outings")).toBe("var(--color-area-social-accent)");
    expect(seriesColorOf("gymSets")).toBe("var(--color-area-gym-accent)");
    expect(seriesColorOf("pagesRead")).toBe(
      "var(--color-area-learning-accent)",
    );
  });

  it("draws a series with no area, mood and energy, with the neutral token", () => {
    expect(seriesToneOf("mood")).toBe("neutral");
    expect(seriesColorOf("energy")).toBe("var(--color-marker-neutral)");
  });

  it("names a token for each of the 22 series", () => {
    expect(STATISTICS_SERIES.map(seriesColorOf)).toHaveLength(22);
    for (const key of STATISTICS_SERIES) {
      expect(seriesColorOf(key)).toMatch(
        /^var\(--color-(area-[a-z]+-accent|marker-neutral)\)$/,
      );
    }
  });
});
