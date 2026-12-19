import type { ScoreResponse } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { EMPTY_SCORE, SCORE, scoreHistory } from "../../../test/score-fixtures";
import { SCORE_HISTORY_WEEKS, hero, type HeroSources } from "./hero";
import { englishWording } from "../../style";

function heroOf(sources: Partial<HeroSources>) {
  return hero(
    { score: undefined, history: undefined, ...sources },
    englishWording,
  );
}

function withChange(change: number): ScoreResponse {
  return { ...SCORE, change };
}

describe("the hero figure", () => {
  it("is the evolution score out of 1000 with its change over 30 days", () => {
    expect(heroOf({ score: SCORE }).card).toMatchObject({
      label: "Evolution score",
      value: "520",
      unit: "/ 1000",
      delta: { direction: "positive", trend: "up", label: "+38" },
      comparison: "over the last 30 days of habits",
    });
  });

  it("colours a falling score as negative and an unchanged score as neutral", () => {
    expect(heroOf({ score: withChange(-12) }).card.delta).toEqual({
      direction: "negative",
      trend: "down",
      label: "−12",
    });
    expect(heroOf({ score: withChange(0) }).card.delta).toEqual({
      direction: "neutral",
      trend: "flat",
      label: "0",
    });
  });

  it("shows a score of zero as a real figure", () => {
    expect(heroOf({ score: EMPTY_SCORE }).card).toMatchObject({
      value: "0",
      unit: "/ 1000",
      delta: { direction: "neutral", label: "0" },
    });
  });

  it("waits for the score without a unit, a change or a period", () => {
    const { card } = heroOf({});

    expect(card.value).toBe("–");
    expect(card.unit).toBeUndefined();
    expect(card.delta).toBeUndefined();
    expect(card.comparison).toBeUndefined();
  });
});

describe("the hero pillars", () => {
  it("are health, learning and social with their description and points out of their maximum", () => {
    expect(
      heroOf({ score: SCORE }).card.bars.map((bar) => [
        bar.label,
        bar.detail,
        bar.value,
        bar.valueRest,
      ]),
    ).toEqual([
      ["Health", "Sleep, alcohol, running, weight, gym, home", "236", "/ 400"],
      ["Learning", "English, reading, vocabulary", "84", "/ 300"],
      ["Social", "People seen", "200", "/ 300"],
    ]);
  });

  it("fill by the part of their maximum", () => {
    const [health, learning, social] = heroOf({ score: SCORE }).card.bars;

    expect(health?.fraction).toBeCloseTo(0.59, 10);
    expect(learning?.fraction).toBeCloseTo(0.28, 10);
    expect(learning?.missing).toBeUndefined();
    expect(social?.fraction).toBeCloseTo(2 / 3, 10);
    expect(health?.placeholder).toBeUndefined();
  });

  it("never show a tracked pillar as not tracked", () => {
    for (const score of [SCORE, EMPTY_SCORE]) {
      const bars = heroOf({ score }).card.bars;

      expect(bars.map((bar) => bar.value)).not.toContain("Not tracked yet");
      expect(bars.every((bar) => bar.missing === undefined)).toBe(true);
    }
    expect(heroOf({ score: EMPTY_SCORE }).card.bars[1]).toMatchObject({
      label: "Learning",
      value: "0",
      valueRest: "/ 300",
      fraction: 0,
    });
  });

  it("show a pillar without a data source as not tracked yet in the place of its value, over a hatched track", () => {
    const withoutSource: ScoreResponse = {
      ...SCORE,
      pillars: SCORE.pillars.map((pillar) =>
        pillar.key === "social"
          ? { ...pillar, points: 0, state: "not_tracked", criteria: [] }
          : pillar,
      ),
    };
    const [health, , social] = heroOf({ score: withoutSource }).card.bars;

    expect(health?.missing).toBeUndefined();
    expect(social).toMatchObject({
      value: "Not tracked yet",
      fraction: null,
      missing: true,
      breakdown: { title: "Social", rows: [], note: "No data source yet" },
    });
    expect(social?.placeholder).toBeUndefined();
    expect("Not tracked yet").toBe("Not tracked yet");
  });

  it("break down into their criteria with their points, and their counts for a weekly habit", () => {
    const [health, learning, social] = heroOf({ score: SCORE }).card.bars;

    expect(health?.breakdown).toEqual({
      title: "Health · last 30 days of habits",
      rows: [
        { label: "Sleep", value: "54 / 70" },
        { label: "Alcohol", value: "47 / 70" },
        { label: "Running", value: "26 / 65" },
        { label: "Weight plan", value: "33 / 65" },
        {
          label: "Gym",
          value: "38 / 65",
          detail: "8 sessions in 30 days · 3 a week",
        },
        {
          label: "Home upkeep",
          value: "38 / 65",
          detail: "13 done · 4 declined · 9 missed in 30 days",
        },
      ],
    });
    expect(learning?.breakdown).toEqual({
      title: "Learning · last 30 days of habits",
      rows: [
        {
          label: "English watching",
          value: "48 / 120",
          detail: "9 episodes in 30 days · 5 a week",
        },
        {
          label: "Reading",
          value: "24 / 120",
          detail: "86 pages in 30 days · 100 a week",
        },
        {
          label: "Vocabulary",
          value: "12 / 60",
          detail: "26 meanings in 30 days · 30 a week",
        },
      ],
    });
    expect(social?.breakdown?.rows).toEqual([
      {
        label: "Outings",
        value: "200 / 300",
        detail: "6 outings in 30 days · 2 a week",
      },
    ]);
  });

  it("say that home upkeep is not tracked yet while no home task was settled", () => {
    const untracked: typeof SCORE = {
      ...SCORE,
      pillars: SCORE.pillars.map((pillar) => ({
        ...pillar,
        criteria: pillar.criteria.map((criterion) =>
          criterion.key === "homeUpkeep"
            ? {
                ...criterion,
                points: 0,
                inputs: { done: 0, declined: 0, missed: 0, tracked: false },
              }
            : criterion,
        ),
      })),
    };

    expect(
      heroOf({ score: untracked }).card.bars[0]?.breakdown?.rows.at(-1),
    ).toEqual({
      label: "Home upkeep",
      value: "Not tracked yet",
    });
  });

  it("keep their three labels without a value while the score loads", () => {
    expect(
      heroOf({}).card.bars.map((bar) => [bar.label, bar.value, bar.fraction]),
    ).toEqual([
      ["Health", "–", null],
      ["Learning", "–", null],
      ["Social", "–", null],
    ]);
    expect(
      heroOf({}).card.bars.every((bar) => bar.breakdown === undefined),
    ).toBe(true);
  });
});

describe("the hero chart", () => {
  it("draws one point per week of the history", () => {
    const history = scoreHistory(
      "2026-05-22",
      "2026-11-13",
      (index) => 380 + index * 2,
    );

    const { chart } = heroOf({ history });

    expect(history.weeks).toHaveLength(SCORE_HISTORY_WEEKS);
    expect(chart.points).toHaveLength(26);
    expect(chart.points.at(0)).toEqual({
      date: new Date(2026, 4, 24),
      value: 380,
    });
    expect(chart.points.at(-1)).toEqual({
      date: new Date(2026, 10, 13),
      value: 430,
    });
    expect(chart.summary).toBe(
      "Evolution score per week over 26 weeks: from 380 on Sun 24 May 2026 to 430 on Fri 13 Nov 2026.",
    );
  });

  it("has no line while every week scores zero, with a single week or while loading", () => {
    const zeros = scoreHistory("2026-05-22", "2026-11-13", () => 0);
    const single = scoreHistory("2026-11-13", "2026-11-13", () => 120);

    expect(heroOf({ history: zeros }).chart).toMatchObject({
      points: [],
      emptyMessage: "No score history yet",
    });
    expect(heroOf({ history: single }).chart.points).toEqual([]);
    expect(heroOf({}).chart).toMatchObject({ points: [], emptyMessage: "–" });
  });
});
