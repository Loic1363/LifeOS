import type { RecordsResponse, ScorePillar } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  EMPTY_SCORE,
  SCORE,
  scoreHistory,
} from "../../../../test/score-fixtures";
import {
  heroSpanAt,
  biggestGain,
  keyFigures,
  pillarRings,
  scoreLayers,
  scoreSummary,
  sourceMilestoneCard,
  withOneContextLine,
} from "./source-hero";
import { englishWording } from "../../../style";

function withChanges(health: number, learning: number, social: number) {
  const changes = { health, learning, social };
  return SCORE.pillars.map((pillar) => ({
    ...pillar,
    change: changes[pillar.key],
  }));
}

describe("biggestGain", () => {
  it("is the pillar whose points rose the most", () => {
    expect(biggestGain(withChanges(63, 12, 20))?.key).toBe("health");
    expect(biggestGain(withChanges(5, 40, 20))?.key).toBe("learning");
  });

  it("takes Health, then Social, then Learning when two rose by as much", () => {
    expect(biggestGain(withChanges(10, 30, 30))?.key).toBe("social");
    expect(biggestGain(withChanges(30, 30, 30))?.key).toBe("health");
  });

  it("is none when no pillar rose", () => {
    expect(biggestGain(withChanges(0, -4, 0))).toBeNull();
    expect(biggestGain([] as ScorePillar[])).toBeNull();
  });
});

describe("scoreSummary", () => {
  it("gives the total out of the maximum, the change over 30 days and the biggest gain", () => {
    const summary = scoreSummary(
      { ...SCORE, total: 307, change: 141, pillars: withChanges(63, 12, 20) },
      null,
      englishWording,
    );

    expect(summary).toMatchObject({
      label: "Evolution score",
      value: 307,
      maximumText: "/ 1000",
      period: "in 30 days",
      gain: { label: "Health", delta: { label: "+63", direction: "positive" } },
      note: null,
    });
    expect(summary.change).toMatchObject({
      label: "+141",
      direction: "positive",
      trend: "up",
    });
  });

  it("leaves the gain out when no pillar rose, and says a fall as such", () => {
    const summary = scoreSummary(
      { ...SCORE, change: -12, pillars: withChanges(-6, 0, -6) },
      null,
      englishWording,
    );

    expect(summary.gain).toBeNull();
    expect(summary.change).toMatchObject({
      direction: "negative",
      trend: "down",
    });
  });

  it("keeps the build-up note of a fresh start", () => {
    expect(scoreSummary(SCORE, { day: 4, days: 30 }, englishWording).note).toBe(
      "Your score builds up over the 30 days after your fresh start (day 4 of 30).",
    );
  });

  it("shows a dash while the score is loading", () => {
    expect(scoreSummary(undefined, undefined, englishWording)).toMatchObject({
      value: null,
      maximumText: null,
      change: null,
      gain: null,
    });
  });
});

describe("pillarRings", () => {
  it("orders the rings Health, Social, Learning, each in its area color with its share of its maximum", () => {
    expect(
      pillarRings(SCORE, englishWording).map((ring) => [
        ring.label,
        ring.area,
        ring.percentText,
        ring.pointsText,
      ]),
    ).toEqual([
      ["Health", "body", "59%", "236 / 400"],
      ["Social", "social", "67%", "200 / 300"],
      ["Learning", "learning", "28%", "84 / 300"],
    ]);
  });

  it("gives each ring the criteria of its pillar for its popover and a spoken description", () => {
    const [health] = pillarRings(SCORE, englishWording);

    expect(health?.description).toBe("Health, 236 of 400 points, 59%");
    expect(health?.breakdown?.title).toBe("Health · last 30 days of habits");
    expect(health?.breakdown?.rows.map((row) => row.label)).toEqual([
      "Sleep",
      "Alcohol",
      "Running",
      "Weight plan",
      "Gym",
      "Home upkeep",
    ]);
  });

  it("labels the English criterion of the Learning ring English watching", () => {
    const learning = pillarRings(SCORE, englishWording).find(
      (ring) => ring.label === "Learning",
    );

    expect(learning?.breakdown?.rows.map((row) => row.label)).toEqual([
      "English watching",
      "Reading",
      "Vocabulary",
    ]);
  });

  it("says a pillar without a data source is not tracked yet", () => {
    const score = {
      ...EMPTY_SCORE,
      pillars: EMPTY_SCORE.pillars.map((pillar) =>
        pillar.key === "learning"
          ? { ...pillar, state: "not_tracked" as const, criteria: [] }
          : pillar,
      ),
    };
    const learning = pillarRings(score, englishWording).at(-1);

    expect(learning).toMatchObject({
      fraction: null,
      percentText: "–",
      pointsText: "Not tracked yet",
    });
  });

  it("shows three empty rings while the score is loading", () => {
    expect(
      pillarRings(undefined, englishWording).map((ring) => [
        ring.label,
        ring.percentText,
      ]),
    ).toEqual([
      ["Health", "–"],
      ["Social", "–"],
      ["Learning", "–"],
    ]);
  });
});

describe("scoreLayers", () => {
  it("stacks the weekly points Health, Social, Learning with the week as label", () => {
    const history = scoreHistory("2026-11-02", "2026-11-11", (index) =>
      index === 0 ? 400 : 500,
    );
    const layers = scoreLayers(history, englishWording);

    expect(layers.layers.map((layer) => layer.key)).toEqual([
      "health",
      "social",
      "learning",
    ]);
    expect(layers.weeks.map((week) => [week.label, [...week.values]])).toEqual([
      ["2 Nov – 8 Nov", [200, 120, 80]],
      ["9 Nov – 11 Nov", [250, 150, 100]],
    ]);
    expect(layers.summary).toContain("from 400 on");
  });

  it("explains an empty history and waits with a dash while loading", () => {
    expect(scoreLayers({ weeks: [] }, englishWording).emptyMessage).toBe(
      "No score history yet",
    );
    expect(scoreLayers(undefined, englishWording).emptyMessage).toBe("–");
  });
});

describe("keyFigures", () => {
  it("keeps the figures of an area and leaves the streak out", () => {
    expect(
      keyFigures([
        { label: "Weight", value: "101", marker: "body" },
        { label: "Sleep score", value: "78", marker: "sleep" },
        { label: "Streak", value: "21", marker: "neutral" },
        { label: "Alcohol this week", value: "1", marker: "drinks" },
      ]).map((figure) => [figure.kpi.label, figure.area]),
    ).toEqual([
      ["Weight", "body"],
      ["Sleep score", "sleep"],
      ["Alcohol this week", "drinks"],
    ]);
  });

  it("keeps the note as the one context line of a figure that has one", () => {
    const [alcohol] = keyFigures([
      {
        label: "Alcohol this week",
        value: "3",
        marker: "drinks",
        delta: { direction: "negative", trend: "up", label: "1 more" },
        comparison: "than last week",
        note: "0 of 5 alcohol-free days",
      },
    ]);

    expect(alcohol?.kpi).toEqual({
      label: "Alcohol this week",
      value: "3",
      marker: "drinks",
      note: "0 of 5 alcohol-free days",
    });
  });

  it("leaves a figure without a note as it is", () => {
    const weight = {
      label: "Weight",
      value: "101",
      marker: "body",
      comparison: "this week",
    } as const;

    expect(keyFigures([weight])[0]?.kpi).toBe(weight);
  });
});

describe("withOneContextLine", () => {
  it("drops the change against last week of an alcohol-free week so far, keeping its alcohol-free days", () => {
    expect(
      withOneContextLine({
        label: "Alcohol this week",
        value: "0",
        comparison: "Alcohol-free so far",
        note: "2 of 5 alcohol-free days",
      }),
    ).toEqual({
      label: "Alcohol this week",
      value: "0",
      note: "2 of 5 alcohol-free days",
    });
  });
});

describe("sourceMilestoneCard", () => {
  const records: RecordsResponse = {
    longestRun: { activityId: 9001, distanceM: 10000, date: "2026-05-01" },
    bestSleep: { score: 87, date: "2026-11-27" },
    longestStreak: { days: 55 },
    lowestWeight: null,
    mostSteps: null,
    bestRunningWeek: null,
    mostGymSessions: null,
  };

  it("leaves the longest logging streak out of the records, the most recent first, with a thick track and no separating line", () => {
    const card = sourceMilestoneCard(
      { plan: undefined, records, today: "2026-11-29" },
      "wide",
      englishWording,
    );

    expect(card.highlights.map((highlight) => highlight.title)).toEqual([
      "Best sleep, 30 nights",
      "Longest run",
    ]);
    expect(card.highlightsFit).toBe("space");
    expect(card.track).toBe("thick");
    expect(card.separated).toBe(false);
  });

  it("shows every record in the free space of the wide layout, and two in one column", () => {
    const sources = { plan: undefined, records, today: "2026-11-29" };

    expect(
      sourceMilestoneCard(sources, "regular", englishWording).highlightsFit,
    ).toBe("all");
    expect(
      sourceMilestoneCard(sources, "narrow", englishWording).highlightsFit,
    ).toBe("all");
  });
});

describe("heroSpanAt", () => {
  const limits = { heroWide: 1200, heroNarrow: 640 };

  it("lays the hero out from its own width, not the window's", () => {
    expect(heroSpanAt(1624, limits)).toBe("wide");
    expect(heroSpanAt(1200, limits)).toBe("wide");
    expect(heroSpanAt(1086, limits)).toBe("regular");
    expect(heroSpanAt(639, limits)).toBe("narrow");
    expect(heroSpanAt(358, limits)).toBe("narrow");
  });

  it("stays regular while it is not measured yet", () => {
    expect(heroSpanAt(0, limits)).toBe("regular");
  });
});
