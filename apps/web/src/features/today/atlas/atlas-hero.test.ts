import type { ScoreResponse } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { SCORE, scoreHistory } from "../../../../test/score-fixtures";
import { weightPlan } from "../../../../test/weight-plan-fixtures";
import {
  levelComparison,
  levelProgress,
  levelView,
  milestoneLine,
  radarView,
  scoreTrend,
} from "./atlas-hero";
import { englishWording } from "../../../style";

function scored(
  total: number,
  level: ScoreResponse["level"],
  change = 0,
): ScoreResponse {
  return { ...SCORE, total, change, level };
}

const heroWords = englishWording.messages.today.score;

describe("the level of the Atlas hero", () => {
  it("names a level with its number, 0 and 10 included", () => {
    expect(heroWords.level("0")).toBe("Level 0");
    expect(heroWords.level("8")).toBe("Level 8");
    expect(heroWords.level("10")).toBe("Level 10");
  });

  it("counts the points in the singular for one point", () => {
    expect(heroWords.points(1)).toBe("1 point");
    expect(heroWords.points(76)).toBe("76 points");
    expect(heroWords.points(100)).toBe("100 points");
  });

  it("compares the level with the level a month ago", () => {
    expect(
      levelComparison({ current: 8, earlier: 6, next: null }, englishWording),
    ).toBe("up from level 6 a month ago");
    expect(
      levelComparison({ current: 8, earlier: 8, next: null }, englishWording),
    ).toBe("same level as a month ago");
    expect(
      levelComparison({ current: 7, earlier: 9, next: null }, englishWording),
    ).toBe("down from level 9 a month ago");
  });

  it("gives the points to the next level, a full level at a boundary, and the highest level at 1000", () => {
    expect(
      levelProgress(
        { current: 8, earlier: 8, next: { level: 9, points: 76 } },
        englishWording,
      ),
    ).toEqual({ figure: "76 points", rest: "to level 9" });
    expect(
      levelProgress(
        {
          current: 8,
          earlier: 8,
          next: { level: 9, points: 100 },
        },
        englishWording,
      ),
    ).toEqual({ figure: "100 points", rest: "to level 9" });
    expect(
      levelProgress(
        { current: 9, earlier: 9, next: { level: 10, points: 1 } },
        englishWording,
      ),
    ).toEqual({ figure: "1 point", rest: "to level 10" });
    expect(
      levelProgress(
        {
          current: 0,
          earlier: 0,
          next: { level: 1, points: 100 },
        },
        englishWording,
      ),
    ).toEqual({ figure: "100 points", rest: "to level 1" });
    expect(
      levelProgress({ current: 10, earlier: 10, next: null }, englishWording),
    ).toEqual({
      figure: "Highest level",
      rest: null,
    });
  });
});

describe("levelView", () => {
  it("shows the level, the score out of 1000, the change in 30 days and the biggest gain", () => {
    const view = levelView(SCORE, null, englishWording);

    expect(view).toMatchObject({
      label: "Evolution score",
      level: "Level 5",
      score: "520",
      maximum: "/ 1000",
      comparison: "up from level 4 a month ago",
      progress: { figure: "80 points", rest: "to level 6" },
      change: { direction: "positive", trend: "up", label: "+38 in 30 days" },
      gain: { pillar: "Health", area: "body", change: "+20" },
      note: null,
      meter: {
        value: 520,
        maximum: 1000,
        valueText: "520 of 1000, level 5",
      },
    });
  });

  it("shows level 0 with no filled segment, and level 10 as the highest", () => {
    expect(
      levelView(
        scored(0, { current: 0, earlier: 0, next: { level: 1, points: 100 } }),
        null,
        englishWording,
      ),
    ).toMatchObject({
      level: "Level 0",
      comparison: "same level as a month ago",
      progress: { figure: "100 points", rest: "to level 1" },
      meter: { value: 0 },
    });
    expect(
      levelView(
        scored(1000, { current: 10, earlier: 9, next: null }, 64),
        null,
        englishWording,
      ),
    ).toMatchObject({
      level: "Level 10",
      comparison: "up from level 9 a month ago",
      progress: { figure: "Highest level", rest: null },
      meter: { value: 1000 },
    });
  });

  it("has no gain when no pillar rose, and a falling change", () => {
    const fallen: ScoreResponse = {
      ...scored(
        480,
        { current: 4, earlier: 5, next: { level: 5, points: 20 } },
        -40,
      ),
      pillars: SCORE.pillars.map((pillar) => ({ ...pillar, change: -5 })),
    };
    const view = levelView(fallen, null, englishWording);

    expect(view.gain).toBeNull();
    expect(view.change).toMatchObject({
      direction: "negative",
      label: "\u221240 in 30 days",
    });
    expect(view.comparison).toBe("down from level 5 a month ago");
  });

  it("waits for the score, and keeps the note of a fresh start", () => {
    const view = levelView(undefined, { day: 3, days: 30 }, englishWording);

    expect(view).toMatchObject({
      level: "Level –",
      score: "–",
      maximum: null,
      comparison: null,
      progress: null,
      change: null,
      gain: null,
      meter: { value: null, valueText: null },
    });
    expect(view.note).toMatch(/day 3 of 30/);
  });
});

describe("scoreTrend", () => {
  it("gives the weekly totals of the history and a summary", () => {
    const trend = scoreTrend(
      scoreHistory("2026-10-01", "2026-11-13", (index) => 400 + index * 10),
      englishWording,
    );

    expect(trend.values[0]).toBe(400);
    expect(trend.values.at(-1)).toBe(400 + (trend.values.length - 1) * 10);
    expect(trend.summary).toMatch(/^Evolution score per week over/);
  });

  it("draws nothing without history", () => {
    expect(scoreTrend(undefined, englishWording).values).toEqual([]);
    expect(scoreTrend({ weeks: [] }, englishWording).values).toEqual([]);
  });
});

describe("radarView", () => {
  it("puts Health at the top, then Social and Learning clockwise, each with its share and points", () => {
    const view = radarView(SCORE, englishWording);

    expect(
      view.axes.map((axis) => [
        axis.label,
        axis.area,
        axis.valueText,
        axis.detailText,
      ]),
    ).toEqual([
      ["Health", "body", "59%", "236 / 400"],
      [
        "Social",
        "social",
        expect.stringMatching(/%$/),
        expect.stringMatching(/ \/ 300$/),
      ],
      [
        "Learning",
        "learning",
        expect.stringMatching(/%$/),
        expect.stringMatching(/ \/ 300$/),
      ],
    ]);
    expect(view.axes[0]?.fraction).toBeCloseTo(236 / 400);
    expect(view.summary).toMatch(
      /^Pillars of the evolution score: Health, 236 of 400 points, 59%; Social/,
    );
  });

  it("waits for the score with empty axes", () => {
    expect(
      radarView(undefined, englishWording).axes.map((axis) => [
        axis.fraction,
        axis.valueText,
      ]),
    ).toEqual([
      [null, "–"],
      [null, "–"],
      [null, "–"],
    ]);
  });
});

describe("milestoneLine", () => {
  it("gives the next weight threshold, what is left and the estimate", () => {
    const plan = weightPlan({
      nextThreshold: {
        thresholdKg: 100,
        fromKg: 111.5,
        remainingKg: 1.7,
        progress: 0.85,
        estimatedDate: "2026-12-04",
      },
    });

    expect(milestoneLine(plan, "2026-11-13", englishWording)).toEqual({
      title: "Under 100 kg",
      marker: "body",
      fraction: 0.85,
      valueText: "1.7 kg to go",
      figure: "1.7 kg",
      rest: "to go, about 3 weeks at your pace",
    });
  });

  it("is absent without a next threshold", () => {
    expect(
      milestoneLine(
        weightPlan({ nextThreshold: null }),
        "2026-11-13",
        englishWording,
      ),
    ).toBeNull();
    expect(milestoneLine(undefined, "2026-11-13", englishWording)).toBeNull();
  });
});
