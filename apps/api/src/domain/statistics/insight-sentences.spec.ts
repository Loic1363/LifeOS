import { describe, expect, it } from "vitest";
import { CAUSAL_OR_MEDICAL } from "../../../test/cautious-words.js";
import {
  TUESDAY_15_DECEMBER,
  drinksLoweringTheNextNight,
  seriesWith,
  testLink,
} from "../../../test/statistics-series.js";
import { addDays } from "../calendar/calendar-date.js";
import { EMPTY_GOALS } from "../goals/goals.js";
import type { NextThreshold } from "../weight/next-threshold.js";
import type { DailyValues } from "./daily-values.js";
import { goalSentence, weekSoFarSentence } from "./goal-wording.js";
import {
  type InsightSentences,
  type SentenceSources,
  insightSentences,
} from "./insight-sentences.js";
import { linkSentence } from "./link-wording.js";
import {
  LINK_CANDIDATES,
  LINK_DELAYS,
  LINK_DIRECTIONS,
} from "./series-links.js";
import { STATISTIC_SERIES_KEYS } from "./statistic-series.js";
import { statisticsWordsOf } from "./statistics-words.js";

const DAYS = 90;
const LAST_90_DAYS = "over the last 90 days";
const { drinks, sleepScore } = drinksLoweringTheNextNight(DAYS);

const WEEK: SentenceSources["week"] = {
  targets: [
    { key: "gym", amount: 1, target: 3 },
    { key: "englishEpisodes", amount: 2, target: 5 },
    { key: "reading", amount: 18, target: 70 },
    { key: "alcoholFreeDays", amount: 2, target: 5 },
    { key: "running", amount: 5.25, target: 18 },
  ],
  drinks: { count: 3, limit: 7 },
};

const MILESTONE: NextThreshold = {
  thresholdKg: 100,
  fromKg: 103,
  remainingKg: 0.6,
  progress: 0.8,
  estimatedDate: addDays(TUESDAY_15_DECEMBER, 43),
};

const GYM_LINK = testLink({
  first: "gymSets",
  second: "energy",
  delay: "nextDay",
  direction: "together",
});
const STRESS_LINK = testLink({
  first: "stress",
  second: "mood",
  lagDays: 0,
  delay: "sameDay",
});

function sentences(parts: Partial<SentenceSources> = {}): InsightSentences {
  return insightSentences({
    language: "en",
    today: TUESDAY_15_DECEMBER,
    periodText: LAST_90_DAYS,
    series: seriesWith(DAYS),
    links: [],
    goals: EMPTY_GOALS,
    week: WEEK,
    milestone: null,
    ...parts,
  });
}

function endingWith(values: DailyValues, end: DailyValues): DailyValues {
  return [...values.slice(0, values.length - end.length), ...end];
}

describe("the sentence of the day", () => {
  it("starts from an unusual yesterday that has a link", () => {
    const series = seriesWith(DAYS, {
      alcoholicDrinks: endingWith(drinks, [5, null]),
      sleepScore,
    });

    expect(sentences({ series, links: [STRESS_LINK, testLink()] }).day).toBe(
      "Yesterday: 5 alcoholic drinks. Over the last 90 days, more alcoholic drinks go with a lower sleep score the next night.",
    );
  });

  it("reads last night for a link that starts with a night, low side included", () => {
    const usual = Array.from({ length: DAYS }, (_, day) => 70 + (day % 10));
    const series = seriesWith(DAYS, { sleepScore: endingWith(usual, [52]) });
    const link = testLink({
      first: "sleepScore",
      second: "energy",
      delay: "followingDay",
      direction: "together",
    });

    expect(sentences({ series, links: [link] }).day).toBe(
      "Last night: sleep score 52. Over the last 90 days, a lower sleep score goes with less energy the following day.",
    );
  });

  it("takes the strongest link that touches a goal after an ordinary day", () => {
    const series = seriesWith(DAYS, {
      alcoholicDrinks: endingWith(drinks, [0, null]),
      sleepScore,
    });

    expect(sentences({ series, links: [STRESS_LINK, testLink()] }).day).toBe(
      "Over the last 90 days, more alcoholic drinks go with a lower sleep score the next night. Your weekly maximum: 7 drinks.",
    );
  });

  it("says since when it counts under 90 days", () => {
    const steps = Array.from({ length: DAYS }, (_, day) =>
      day >= DAYS - 8 ? 4000 : 8000 + (day % 5) * 100,
    );
    const since = sentences({
      periodText: "since 25 Nov",
      links: [STRESS_LINK],
      series: seriesWith(DAYS, { steps: endingWith(steps, [null]) }),
    });

    expect(since.day).toBe(
      "Since 25 Nov, higher stress goes with a lower mood the same day.",
    );
    expect(since.week).toMatch(/against 7,\d{3} steps since 25 Nov\.$/);
  });

  it("falls back to the strongest link, then to nothing", () => {
    expect(sentences({ links: [STRESS_LINK] }).day).toBe(
      "Over the last 90 days, higher stress goes with a lower mood the same day.",
    );
    expect(sentences().day).toBeNull();
  });
});

describe("the sentence of the week", () => {
  it("joins a weekly target and its link", () => {
    expect(sentences({ links: [GYM_LINK, testLink()] }).week).toBe(
      "This week so far: 3 of 7 drinks at most. Over the last 90 days, more alcoholic drinks go with a lower sleep score the next night.",
    );
  });

  it("does not repeat the link of the day", () => {
    const only = sentences({ links: [GYM_LINK] });

    expect(only.day).toContain("more gym sets go with more energy");
    expect(only.week).toBeNull();
  });

  it("compares the last seven finished days with the usual when they differ", () => {
    const steps = Array.from({ length: DAYS }, (_, day) =>
      day >= DAYS - 8 ? 4000 : 8000 + (day % 5) * 100,
    );
    const series = seriesWith(DAYS, { steps: endingWith(steps, [null]) });

    expect(sentences({ series }).week).toMatch(
      /^Last 7 days, average per day: 4,000 steps, against 7,\d{3} steps over the last 90 days\.$/,
    );
  });

  it("needs five of the last seven days, and a clear difference", () => {
    const usual = Array.from({ length: DAYS }, (_, day) => 60 + (day % 7));
    const weekOf = (values: DailyValues) =>
      sentences({ series: seriesWith(DAYS, { sleepScore: values }) }).week;

    expect(
      weekOf(endingWith(usual, [40, 40, 40, 40, null, null, null])),
    ).toBeNull();
    expect(
      weekOf(endingWith(usual, [40, 40, 40, 40, 40, null, null])),
    ).toContain("sleep score 40, against ");
    expect(weekOf(usual)).toBeNull();
  });

  it("needs 21 earlier days to know the usual", () => {
    const known = (days: number): DailyValues =>
      Array.from({ length: DAYS }, (_, day) =>
        day < DAYS - days ? null : day >= DAYS - 7 ? 40 : 60 + (day % 7),
      );
    const weekOf = (values: DailyValues) =>
      sentences({ series: seriesWith(DAYS, { sleepScore: values }) }).week;

    expect(weekOf(known(27))).toBeNull();
    expect(weekOf(known(28))).not.toBeNull();
  });

  it("ends with the next weight milestone at the current pace", () => {
    const weekWith = (changes: Partial<NextThreshold>) =>
      sentences({ milestone: { ...MILESTONE, ...changes } }).week;

    expect(weekWith({})).toBe(
      "Next weight milestone: 100 kg, 0.6 kg to go, in about 6 weeks at your current pace.",
    );
    expect(
      weekWith({ estimatedDate: addDays(TUESDAY_15_DECEMBER, 2) }),
    ).toContain("in about 1 week at");
    expect(weekWith({ estimatedDate: null })).toBeNull();
  });
});

describe("the goals in the sentences", () => {
  it("are the ones that are set, or the defaults the score counts with", () => {
    expect(goalSentence("gymSets", EMPTY_GOALS, "en")).toBe(
      "Your weekly target: 3 gym sessions.",
    );
    expect(
      goalSentence("pagesRead", { ...EMPTY_GOALS, weeklyPagesRead: 70 }, "en"),
    ).toBe("Your weekly target: 70 pages.");
    expect(
      goalSentence(
        "alcoholicDrinks",
        { ...EMPTY_GOALS, weeklyDrinkLimit: 1 },
        "en",
      ),
    ).toBe("Your weekly maximum: 1 drink.");
    expect(
      goalSentence("weight", { ...EMPTY_GOALS, targetWeightKg: 92 }, "en"),
    ).toBe("Your target weight: 92 kg.");
  });

  it("are left out when there is none", () => {
    expect(goalSentence("weight", EMPTY_GOALS, "en")).toBeNull();
    expect(goalSentence("runningDistance", EMPTY_GOALS, "en")).toBeNull();
    expect(goalSentence("mood", EMPTY_GOALS, "en")).toBeNull();
    expect(weekSoFarSentence("mood", WEEK, "en")).toBeNull();
    expect(
      weekSoFarSentence("runningDistance", { ...WEEK, targets: [] }, "en"),
    ).toBeNull();
  });

  it("tell the week so far for each weekly target", () => {
    const keys = [
      "gymSets",
      "englishTime",
      "pagesRead",
      "runningDistance",
    ] as const;

    expect(keys.map((key) => weekSoFarSentence(key, WEEK, "en"))).toEqual([
      "This week so far: 1 of 3 gym sessions.",
      "This week so far: 2 of 5 English episodes.",
      "This week so far: 18 of 70 pages.",
      "This week so far: 5.3 of 18 km.",
    ]);
  });
});

describe("the wording rules", () => {
  const linkSentences = LINK_CANDIDATES.flatMap(({ first, second }) =>
    LINK_DELAYS.flatMap((delay) =>
      LINK_DIRECTIONS.flatMap((direction) =>
        (["high", "low"] as const).map((side) =>
          linkSentence(
            { first, second, delay, direction },
            LAST_90_DAYS,
            "en",
            side,
          ),
        ),
      ),
    ),
  );

  it("never speak of causes and never advise, whatever the link and the goal", () => {
    const goals = { ...EMPTY_GOALS, targetWeightKg: 92, weeklyRunningKm: 18 };
    const texts = [
      ...linkSentences,
      ...STATISTIC_SERIES_KEYS.flatMap((key) => [
        goalSentence(key, goals, "en"),
        weekSoFarSentence(key, WEEK, "en"),
      ]),
      ...Object.values(statisticsWordsOf("en").delays),
      sentences({ milestone: MILESTONE }).week,
    ].filter((text) => text !== null);

    expect(texts.filter((text) => CAUSAL_OR_MEDICAL.test(text))).toEqual([]);
  });

  it("say of every link that one series goes with the other", () => {
    expect(linkSentences.length).toBeGreaterThan(1000);
    expect(linkSentences.every((text) => /\bgo(es)? with\b/.test(text))).toBe(
      true,
    );
  });
});
