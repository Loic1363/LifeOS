import { describe, expect, it } from "vitest";
import { PLAN_HEADLINES } from "../weight/plan-headline.js";
import {
  ALCOHOL_FEWER_WEEKS_POINTS,
  ALCOHOL_FREE_DAYS_POINTS,
  ALCOHOL_LIMIT_WEEKS_POINTS,
  RUNNING_KM_WITHOUT_GOAL,
  SCORE_CHANGE_DAYS,
  SCORE_CRITERIA,
  SCORE_CRITERION_MAXIMUM,
  SCORE_HISTORY_MAX_WEEKS,
  SCORE_MAXIMUM,
  SCORE_PILLARS,
  SCORE_PILLAR_CRITERIA,
  SCORE_PILLAR_MAXIMUM,
  SLEEP_SCORE_FULL,
  SCORE_WINDOW_DAYS,
  WEIGHT_HEADLINE_POINTS,
  WEIGHT_POINTS_WITHOUT_HEADLINE,
  cappedPoints,
  cappedShare,
} from "./score-rules.js";

describe("the rules of the evolution score", () => {
  it("measure 30 days out of 1000 and compare with 30 days earlier", () => {
    expect(SCORE_WINDOW_DAYS).toBe(30);
    expect(SCORE_CHANGE_DAYS).toBe(30);
    expect(SCORE_MAXIMUM).toBe(1000);
    expect(SCORE_HISTORY_MAX_WEEKS).toBe(104);
  });

  it("give 400 points to health and 300 to learning and to social", () => {
    expect(SCORE_PILLAR_MAXIMUM).toEqual({
      health: 400,
      learning: 300,
      social: 300,
    });
  });

  it("add the pillars up to the maximum of the score", () => {
    const sum = SCORE_PILLARS.reduce(
      (total, pillar) => total + SCORE_PILLAR_MAXIMUM[pillar],
      0,
    );

    expect(sum).toBe(SCORE_MAXIMUM);
  });

  it.each(["health", "learning", "social"] as const)(
    "add the criteria of %s up to the maximum of the pillar",
    (pillar) => {
      const sum = SCORE_PILLAR_CRITERIA[pillar].reduce(
        (total, criterion) => total + SCORE_CRITERION_MAXIMUM[criterion],
        0,
      );

      expect(sum).toBe(SCORE_PILLAR_MAXIMUM[pillar]);
    },
  );

  it("give health six criteria, sleep and alcohol of 70 points and the others of 65, home upkeep last", () => {
    expect(SCORE_PILLAR_CRITERIA.health).toEqual([
      "sleep",
      "alcohol",
      "running",
      "weight",
      "gym",
      "homeUpkeep",
    ]);
    expect(
      SCORE_PILLAR_CRITERIA.health.map(
        (criterion) => SCORE_CRITERION_MAXIMUM[criterion],
      ),
    ).toEqual([70, 70, 65, 65, 65, 65]);
  });

  it("scale the alcohol and weight points to their maximum, with the shares they had out of 100", () => {
    expect([
      ALCOHOL_FREE_DAYS_POINTS,
      ALCOHOL_LIMIT_WEEKS_POINTS,
      ALCOHOL_FEWER_WEEKS_POINTS,
    ]).toEqual(
      [50, 30, 20].map(
        (points) => (points * SCORE_CRITERION_MAXIMUM.alcohol) / 100,
      ),
    );
    expect(Object.values(WEIGHT_HEADLINE_POINTS)).toEqual(
      [100, 80, 70, 50, 30, 0].map(
        (points) => (points * SCORE_CRITERION_MAXIMUM.weight) / 100,
      ),
    );
  });

  it("give learning its three criteria and place every criterion in one pillar", () => {
    expect(SCORE_PILLAR_CRITERIA.learning).toEqual([
      "englishEpisodes",
      "reading",
      "vocabulary",
    ]);
    expect(SCORE_PILLAR_CRITERIA.social).toEqual(["outings"]);
    expect(SCORE_CRITERION_MAXIMUM).toMatchObject({
      englishEpisodes: 120,
      reading: 120,
      vocabulary: 60,
      outings: 300,
    });
    expect(
      SCORE_PILLARS.flatMap((pillar) => SCORE_PILLAR_CRITERIA[pillar]),
    ).toEqual(SCORE_CRITERIA);
  });

  it("split the alcohol points between free days, weeks within the limit and weeks with fewer drinks", () => {
    expect(ALCOHOL_FREE_DAYS_POINTS).toBe(35);
    expect(ALCOHOL_LIMIT_WEEKS_POINTS).toBe(21);
    expect(ALCOHOL_FEWER_WEEKS_POINTS).toBe(14);
    expect(
      ALCOHOL_FREE_DAYS_POINTS +
        ALCOHOL_LIMIT_WEEKS_POINTS +
        ALCOHOL_FEWER_WEEKS_POINTS,
    ).toBe(SCORE_CRITERION_MAXIMUM.alcohol);
  });

  it("ask for a sleep score of 100 and 40 km without a goal", () => {
    expect(SLEEP_SCORE_FULL).toBe(100);
    expect(RUNNING_KM_WITHOUT_GOAL).toBe(40);
  });

  it("give points to every plan headline, none without a headline", () => {
    expect(WEIGHT_HEADLINE_POINTS).toEqual({
      on_track: 65,
      faster_than_planned: 52,
      catching_up: 45.5,
      slowing_down: 32.5,
      behind_plan: 19.5,
      not_enough_data: 0,
    });
    expect(Object.keys(WEIGHT_HEADLINE_POINTS)).toEqual([...PLAN_HEADLINES]);
    expect(WEIGHT_POINTS_WITHOUT_HEADLINE).toBe(0);
    expect(Math.max(...Object.values(WEIGHT_HEADLINE_POINTS))).toBe(
      SCORE_CRITERION_MAXIMUM.weight,
    );
  });
});

describe("cappedPoints", () => {
  it("keeps points between zero and the maximum", () => {
    expect(cappedPoints(42.5, 100)).toBe(42.5);
    expect(cappedPoints(120, 100)).toBe(100);
    expect(cappedPoints(-3, 100)).toBe(0);
    expect(cappedPoints(Number.NaN, 100)).toBe(0);
  });
});

describe("cappedShare", () => {
  it("is the part of the full value, between zero and one", () => {
    expect(cappedShare(3, 6)).toBe(0.5);
    expect(cappedShare(6, 6)).toBe(1);
    expect(cappedShare(9, 6)).toBe(1);
    expect(cappedShare(-1, 6)).toBe(0);
  });

  it("is complete when nothing is asked", () => {
    expect(cappedShare(0, 0)).toBe(1);
  });
});
