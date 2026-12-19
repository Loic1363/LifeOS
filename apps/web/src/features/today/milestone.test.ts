import type { NextThreshold, RecordsResponse } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { weightPlan } from "../../../test/weight-plan-fixtures";
import {
  milestoneCard,
  nextMilestone,
  paceEstimate,
  recordHighlights,
} from "./milestone";
import { englishWording } from "../../style";

const TODAY = "2026-11-13";

const UNDER_100: NextThreshold = {
  thresholdKg: 100,
  fromKg: 111.5,
  remainingKg: 1.7,
  progress: 0.852174,
  estimatedDate: "2026-12-04",
};

const NO_RECORDS: RecordsResponse = {
  longestRun: null,
  bestSleep: null,
  longestStreak: null,
  lowestWeight: null,
  mostSteps: null,
  bestRunningWeek: null,
  mostGymSessions: null,
};

const RECORDS: RecordsResponse = {
  longestRun: { activityId: 9001, date: "2026-11-08", distanceM: 12_350.4 },
  bestSleep: { date: "2026-11-03", score: 91 },
  longestStreak: { days: 39 },
  lowestWeight: null,
  mostSteps: null,
  bestRunningWeek: null,
  mostGymSessions: null,
};

function planWith(nextThreshold: NextThreshold | null) {
  return weightPlan({ nextThreshold });
}

describe("paceEstimate", () => {
  it.each([
    [1, "about 1 day at your pace"],
    [9, "about 9 days at your pace"],
    [13, "about 13 days at your pace"],
    [14, "about 2 weeks at your pace"],
    [21, "about 3 weeks at your pace"],
    [59, "about 8 weeks at your pace"],
    [60, "about 2 months at your pace"],
    [200, "about 7 months at your pace"],
  ])("words %i days as %s", (days, text) => {
    expect(paceEstimate(days, englishWording)).toBe(text);
  });
});

describe("nextMilestone", () => {
  it("names the threshold, its progress, the kilograms left and the estimate", () => {
    expect(nextMilestone(planWith(UNDER_100), TODAY, englishWording)).toEqual({
      marker: "body",
      title: "Under 100 kg",
      fraction: 0.852174,
      valueText: "1.7 kg to go",
      detail: "1.7 kg to go · about 3 weeks at your pace",
      remaining: {
        figure: "1.7 kg",
        text: "to go",
        estimate: "about 3 weeks at your pace",
      },
    });
  });

  it("has no estimate without a trend", () => {
    const milestone = nextMilestone(
      planWith({ ...UNDER_100, estimatedDate: null }),
      TODAY,
      englishWording,
    );

    expect(milestone?.detail).toBe("1.7 kg to go");
    expect(milestone?.remaining).toEqual({ figure: "1.7 kg", text: "to go" });
  });

  it("has no estimate for a date that is not ahead, or without knowing today", () => {
    expect(
      nextMilestone(
        planWith({ ...UNDER_100, estimatedDate: TODAY }),
        TODAY,
        englishWording,
      )?.detail,
    ).toBe("1.7 kg to go");
    expect(
      nextMilestone(planWith(UNDER_100), undefined, englishWording)?.detail,
    ).toBe("1.7 kg to go");
  });

  it("keeps an under milestone open at exactly its weight, and says the weight is at it", () => {
    const onTheLine = nextMilestone(
      planWith({
        thresholdKg: 100,
        fromKg: 111.5,
        remainingKg: 0,
        progress: 1,
        estimatedDate: null,
      }),
      TODAY,
      englishWording,
    );

    expect(onTheLine).toMatchObject({
      title: "Under 100 kg",
      fraction: 1,
      valueText: "At 100 kg",
      detail: "At 100 kg",
      remaining: { text: "At 100 kg" },
    });
  });

  it("calls the last threshold the target", () => {
    const target = nextMilestone(
      planWith({
        thresholdKg: 80,
        fromKg: 85,
        remainingKg: 1.2,
        progress: 0.76,
        estimatedDate: null,
      }),
      TODAY,
      englishWording,
    );

    expect(target?.title).toBe("Target 80 kg");
  });

  it("is absent once the target is reached and while the plan loads", () => {
    expect(
      nextMilestone(planWith(null), TODAY, englishWording),
    ).toBeUndefined();
    expect(nextMilestone(undefined, TODAY, englishWording)).toBeUndefined();
  });
});

describe("recordHighlights", () => {
  it("lists the longest run, the best sleep and the longest streak", () => {
    expect(recordHighlights(RECORDS, TODAY, englishWording)).toEqual([
      {
        key: "longest-run",
        marker: "activity",
        title: "Longest run",
        value: "12.4 km",
        detail: "Sun 8 Nov",
      },
      {
        key: "best-sleep",
        marker: "sleep",
        title: "Best sleep score in 30 nights",
        value: "91",
        detail: "Tue 3 Nov",
      },
      {
        key: "longest-streak",
        marker: "neutral",
        title: "Longest logging streak",
        value: "39 days",
      },
    ]);
  });

  it("gives the year of a record from another year", () => {
    const [run] = recordHighlights(
      {
        ...NO_RECORDS,
        longestRun: { activityId: 1, date: "2024-05-04", distanceM: 15_000 },
      },
      TODAY,
      englishWording,
    );

    expect(run?.detail).toBe("4 May 2024");
  });

  it("omits every record without data", () => {
    expect(recordHighlights(NO_RECORDS, TODAY, englishWording)).toEqual([]);
    expect(recordHighlights(undefined, TODAY, englishWording)).toEqual([]);
    expect(
      recordHighlights(
        { ...NO_RECORDS, longestStreak: { days: 1 } },
        TODAY,
        englishWording,
      ),
    ).toEqual([
      {
        key: "longest-streak",
        marker: "neutral",
        title: "Longest logging streak",
        value: "1 day",
      },
    ]);
  });
});

describe("milestoneCard", () => {
  it("holds the next milestone and the records", () => {
    const card = milestoneCard(
      {
        plan: planWith(UNDER_100),
        records: RECORDS,
        today: TODAY,
      },
      englishWording,
    );

    expect(card.label).toBe("Next milestone");
    expect(card.milestone?.title).toBe("Under 100 kg");
    expect(card.highlightsLabel).toBe("Records");
    expect(card.highlights).toHaveLength(3);
  });

  it("omits the milestone block once the target is reached", () => {
    const card = milestoneCard(
      {
        plan: planWith(null),
        records: RECORDS,
        today: TODAY,
      },
      englishWording,
    );

    expect("milestone" in card).toBe(false);
    expect(card.highlights).toHaveLength(3);
  });

  it("says when there is neither, and waits while loading", () => {
    expect(
      milestoneCard(
        { plan: planWith(null), records: NO_RECORDS, today: TODAY },
        englishWording,
      ).empty,
    ).toBe("No milestone or record yet");
    expect(
      milestoneCard(
        { plan: undefined, records: undefined, today: undefined },
        englishWording,
      ).empty,
    ).toBe("–");
  });
});
