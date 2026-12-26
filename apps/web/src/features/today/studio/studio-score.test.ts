import { describe, expect, it } from "vitest";
import { SCORE } from "../../../../test/score-fixtures";
import { englishWording, wordingOf } from "../../../style";
import { pillarRows, scoreCentre } from "./studio-score";

describe("pillarRows", () => {
  it("gives Health, Social and Learning their points, share and change over 30 days", () => {
    expect(
      pillarRows(SCORE, englishWording).map(
        ({ key, area, label, points, share, change, fraction }) => ({
          key,
          area,
          label,
          points,
          share,
          change,
          fraction,
        }),
      ),
    ).toEqual([
      {
        key: "health",
        area: "body",
        label: "Health",
        points: "236 / 400",
        share: "59%",
        change: "+20",
        fraction: 236 / 400,
      },
      {
        key: "social",
        area: "social",
        label: "Social",
        points: "200 / 300",
        share: "67%",
        change: "+6",
        fraction: 200 / 300,
      },
      {
        key: "learning",
        area: "learning",
        label: "Learning",
        points: "84 / 300",
        share: "28%",
        change: "+12",
        fraction: 84 / 300,
      },
    ]);
  });

  it("reads each row for screen readers", () => {
    expect(pillarRows(SCORE, englishWording)[0]?.summary).toBe(
      "Health: 236 of 400 points, 59%, +20 in 30 days",
    );
  });

  it("shows no value while the score loads, and says a pillar is not tracked", () => {
    expect(
      pillarRows(undefined, englishWording).map(({ points, fraction }) => [
        points,
        fraction,
      ]),
    ).toEqual([
      ["–", null],
      ["–", null],
      ["–", null],
    ]);
    const untracked = {
      ...SCORE,
      pillars: SCORE.pillars.map((pillar) =>
        pillar.key === "social"
          ? { ...pillar, state: "not_tracked" as const }
          : pillar,
      ),
    };
    expect(pillarRows(untracked, englishWording)[1]).toMatchObject({
      points: "Not tracked yet",
      fraction: null,
      change: null,
    });
  });
});

describe("scoreCentre", () => {
  it("writes the score, then the level and the change over 30 days", () => {
    const rows = pillarRows(SCORE, englishWording);
    expect(scoreCentre(SCORE, rows, englishWording)).toMatchObject({
      score: 520,
      scoreText: "520",
      line: "Level 5 · +38 in 30 days",
    });
    expect(scoreCentre(SCORE, rows, wordingOf("fr")).line).toBe(
      "Niveau 5 · +38 en 30 jours",
    );
    expect(scoreCentre(SCORE, rows, englishWording).summary).toMatch(
      /^Evolution score 520 out of 1000\. Health: 236 of 400 points/,
    );
  });

  it("waits with no value while the score loads", () => {
    expect(scoreCentre(undefined, [], englishWording)).toMatchObject({
      score: null,
      scoreText: "–",
      line: "Level –",
    });
  });
});
