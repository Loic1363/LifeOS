import { describe, expect, it } from "vitest";
import { wordingOf } from "../../../style";
import { studioPeriodText } from "./studio-insights-period";

const SINCE_START = {
  asked: null,
  days: 436,
  start: "2025-10-20",
  from: "2025-10-20",
  to: "2026-12-30",
} as const;

describe("the period under the title of Studio Insights", () => {
  it("says since when and how many days, when the period reaches the start", () => {
    expect(studioPeriodText(SINCE_START, wordingOf("en"))).toBe(
      "Since 20 Oct 2025 · 436 days",
    );
    expect(studioPeriodText(SINCE_START, wordingOf("fr"))).toBe(
      "Depuis le 20 oct. 2025 · 436 jours",
    );
  });

  it("gives the dates of a shorter period", () => {
    expect(
      studioPeriodText(
        { ...SINCE_START, asked: 90, days: 90, from: "2026-10-02" },
        wordingOf("en"),
      ),
    ).toBe("2 Oct to 30 Dec 2026 · 90 days");
  });

  it("still says since the start when a longer period is cut at the start", () => {
    expect(
      studioPeriodText(
        {
          ...SINCE_START,
          asked: 365,
          days: 100,
          start: "2026-09-22",
          from: "2026-09-22",
        },
        wordingOf("en"),
      ),
    ).toBe("Since 22 Sep · 100 days");
  });
});
