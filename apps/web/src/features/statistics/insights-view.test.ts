import { STATISTICS_SERIES } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  DRINKS_LINK,
  ENOUGH_DAYS,
  NO_DAY,
  TWELVE_DAYS,
  linkedStatistics,
  statisticsAnswer,
  statisticsSeries,
} from "../../../test/statistics-fixtures";
import { sizesPx } from "../../style/tokens/scale";
import {
  chosenSeriesOf,
  chosenViews,
  daysOf,
  firstSeriesOf,
  insightsSpanAt,
  linkViews,
  longerPeriodText,
  noDataMessage,
  noLinkMessage,
  sentenceViews,
  shortPeriodNote,
} from "./insights-view";
import { englishWording } from "../../style";

describe("what the address asks for", () => {
  it("reads two to four known series, each once", () => {
    expect(chosenSeriesOf("steps,mood")).toEqual(["steps", "mood"]);
    expect(chosenSeriesOf("steps,nothing,steps,mood")).toEqual([
      "steps",
      "mood",
    ]);
    expect(chosenSeriesOf("steps,mood,energy,water,coffee")).toEqual([
      "steps",
      "mood",
      "energy",
      "water",
    ]);
    expect(chosenSeriesOf("steps")).toBeNull();
    expect(chosenSeriesOf(null)).toBeNull();
  });
});

describe("the series shown first", () => {
  it("are those of the strongest link", () => {
    expect(
      firstSeriesOf({ ...linkedStatistics(90), links: [DRINKS_LINK] }),
    ).toEqual(["alcoholicDrinks", "sleepScore"]);
  });

  it("are the drinks and the sleep score without a link", () => {
    expect(firstSeriesOf({ ...linkedStatistics(90), links: [] })).toEqual([
      "alcoholicDrinks",
      "sleepScore",
    ]);
  });

  it("are the two with the most days when one of them is missing", () => {
    const series = [
      statisticsSeries("sleepScore", 30, (day) => (day < 5 ? 70 : null)),
      statisticsSeries("mood", 30, () => 3),
      statisticsSeries("steps", 30, (day) => (day < 9 ? 8000 : null)),
    ];

    expect(firstSeriesOf({ series, links: [] })).toEqual(["mood", "steps"]);
    expect(firstSeriesOf({ series: series.slice(1, 2), links: [] })).toEqual([
      "mood",
      "alcoholicDrinks",
    ]);
  });
});

describe("the views of the chosen series", () => {
  it("names every series", () => {
    expect(
      new Set(Object.values(englishWording.messages.statistics.series)).size,
    ).toBe(STATISTICS_SERIES.length);
  });

  it("tells apart the series of one area by their line", () => {
    const views = chosenViews(
      linkedStatistics(90),
      ["sleepScore", "alcoholicDrinks", "sleepDuration", "deepSleep"],
      englishWording,
    );

    expect(views.map(({ area, pattern }) => [area, pattern])).toEqual([
      ["sleep", "solid"],
      ["drinks", "solid"],
      ["sleep", "dashed"],
      ["sleep", "dotted"],
    ]);
  });

  it("gives both ends of a line in real units", () => {
    const ranges = chosenViews(
      linkedStatistics(90),
      ["sleepDuration", "alcoholicDrinks", "coffee", "steps"],
      englishWording,
    ).map((view) => view.range);

    expect(ranges).toEqual([
      "7 h to 7 h 30 min",
      "0 to 2 drinks",
      "2 cups",
      "no value",
    ]);
  });

  it("gives each weekday its average, its days and its share of the highest", () => {
    const [view] = chosenViews(
      linkedStatistics(90),
      ["sleepScore"],
      englishWording,
    );

    expect(view?.weekdays[0]).toEqual({
      name: "Mon",
      value: "–",
      days: "1 day",
      share: 0,
    });
    expect(view?.weekdays[3]).toEqual({
      name: "Thu",
      value: "3",
      days: "12 days",
      share: 0.5,
    });
    expect(view?.weekdays).toHaveLength(7);
  });

  it("has one date per day, across the change to winter time", () => {
    const days = daysOf(linkedStatistics(90));

    expect(days).toHaveLength(90);
    expect(days[0]).toEqual(new Date(2026, 8, 17));
    expect(days[89]).toEqual(new Date(2026, 11, 15));
  });
});

describe("the links", () => {
  it("say the strength, the delay and the days, and which one is shown", () => {
    const links = linkViews(
      linkedStatistics(90),
      ["sleepScore", "alcoholicDrinks"],
      englishWording,
    );

    expect(links[0]).toMatchObject({
      text: "More alcoholic drinks go with a lower sleep score",
      strength: "Strong",
      detail: ", the next night, 88 days",
      areas: ["drinks", "sleep"],
      selected: true,
    });
    expect(links[1]).toMatchObject({ strength: "Light", selected: false });
  });

  it("are not selected when a third series is on the chart", () => {
    expect(
      linkViews(
        linkedStatistics(90),
        ["sleepScore", "alcoholicDrinks", "mood"],
        englishWording,
      ).some((link) => link.selected),
    ).toBe(false);
  });
});

describe("the messages without a link", () => {
  it("say how many days are still needed", () => {
    expect(
      noLinkMessage(
        statisticsAnswer(90, { readiness: TWELVE_DAYS }),
        englishWording,
      ),
    ).toBe(
      "Links need 21 days with both values. The closest pair has 12: 9 more days.",
    );
    expect(
      noLinkMessage(
        statisticsAnswer(90, {
          readiness: { ...TWELVE_DAYS, pairedDays: 20, daysNeeded: 1 },
        }),
        englishWording,
      ),
    ).toContain("The closest pair has 20: 1 more day.");
    expect(
      noLinkMessage(
        statisticsAnswer(90, { readiness: { ...NO_DAY, state: "tooFewDays" } }),
        englishWording,
      ),
    ).toContain("No two series share a day yet: 21 more days.");
  });

  it("say that nothing is reliable, and nothing when there are links", () => {
    expect(
      noLinkMessage(
        statisticsAnswer(365, {
          readiness: ENOUGH_DAYS,
          days: 365,
          start: "2024-01-01",
        }),
        englishWording,
      ),
    ).toContain("No reliable link over the last 365 days.");
    expect(
      noLinkMessage(
        statisticsAnswer(null, { readiness: ENOUGH_DAYS }),
        englishWording,
      ),
    ).toContain("No reliable link since 17 Sep.");
    expect(noLinkMessage(linkedStatistics(90), englishWording)).toBeNull();
  });

  it("explain at 30 days that the period is too short", () => {
    const short = statisticsAnswer(30, { readiness: ENOUGH_DAYS });

    expect(noLinkMessage(short, englishWording)).toBeNull();
    expect(shortPeriodNote(short, englishWording)).toBe(
      "30 days are too few for links.",
    );
    expect(shortPeriodNote(linkedStatistics(30), englishWording)).toBe(
      "30 days are too few for most links.",
    );
    expect(shortPeriodNote(linkedStatistics(90), englishWording)).toBeNull();
    expect(longerPeriodText(short, englishWording)).toBe("Show since 17 Sep");
  });

  it("offers nothing longer when the start date is closer than the period asked", () => {
    const since = statisticsAnswer(90, {
      days: 25,
      start: "2026-11-21",
      readiness: ENOUGH_DAYS,
    });

    expect(shortPeriodNote(since, englishWording)).toBe(
      "25 days are too few for links.",
    );
    expect(longerPeriodText(since, englishWording)).toBeNull();
    expect(
      shortPeriodNote(
        {
          ...since,
          days: 12,
          readiness: TWELVE_DAYS,
          from: "2026-11-21",
        },
        englishWording,
      ),
    ).toBeNull();
  });

  it("say since when there is no value", () => {
    expect(noDataMessage(statisticsAnswer(30), englishWording)).toMatch(
      /^No daily value over the last 30 days\./,
    );
    expect(noDataMessage(statisticsAnswer(null), englishWording)).toMatch(
      /^No daily value since 17 Sep\./,
    );
  });
});

describe("the sentences", () => {
  it("are shown as the API wrote them", () => {
    expect(
      sentenceViews(linkedStatistics(90), englishWording).map(
        ({ title, said }) => [title, said],
      ),
    ).toEqual([
      ["Today", true],
      ["This week", true],
    ]);
  });

  it("say plainly that nothing reliable can be said", () => {
    const texts = (readiness: typeof ENOUGH_DAYS) =>
      sentenceViews(
        statisticsAnswer(null, {
          sentences: { day: null, week: null, readiness },
        }),
        englishWording,
      ).map(({ text }) => text);

    expect(texts(ENOUGH_DAYS)).toEqual([
      "Nothing reliable to say today.",
      "Nothing reliable to say this week.",
    ]);
    expect(texts(TWELVE_DAYS)[0]).toBe(
      "Nothing reliable to say today. Links over the last 90 days need 9 more days.",
    );
    expect(
      sentenceViews(
        statisticsAnswer(null, {
          start: "2026-11-25",
          sentences: { day: null, week: null, readiness: TWELVE_DAYS },
        }),
        englishWording,
      )[0]?.text,
    ).toBe(
      "Nothing reliable to say today. Links since 25 Nov need 9 more days.",
    );
  });
});

describe("the columns", () => {
  it("puts the links beside the chart from 1120 px", () => {
    expect(insightsSpanAt(1624, sizesPx)).toBe("split");
    expect(insightsSpanAt(1120, sizesPx)).toBe("split");
    expect(insightsSpanAt(1119, sizesPx)).toBe("stacked");
    expect(insightsSpanAt(0, sizesPx)).toBe("split");
  });
});
