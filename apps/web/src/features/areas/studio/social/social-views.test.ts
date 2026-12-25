import { describe, expect, it } from "vitest";
import { rulesOf } from "../../../../../test/css-rules";
import {
  NORA,
  emptySocial,
  filledSocial,
} from "../../../../../test/social-fixtures";
import { englishWording, wordingOf } from "../../../../style";
import { personToneOf } from "../../../../ui";
import {
  brightestIndexes,
  eveningFiguresOf,
  eveningRangesOf,
  homeLinesOf,
  sleepComparisonOf,
  weekdayBarsOf,
} from "./evenings-view";
import {
  dayMarkOf,
  latestOutingsOf,
  outingWeekBarsOf,
  outingsFiguresOf,
  outingsMatrixOf,
  signedCount,
} from "./outings-view";
import {
  bubblePeopleOf,
  peopleFiguresOf,
  personBarsOf,
  quietPeopleOf,
  quietShareOf,
} from "./people-view";
import { scoreChangeOf, scoreFiguresOf, scoreWeekBarsOf } from "./score-view";
import { clockOf } from "./social-clock";
import figureStyles from "./social-figures.module.css?raw";
import { socialTabSummaryOf } from "./social-tab-summaries";
import { SOCIAL_TABS, addressedSocialTab, socialTabOf } from "./social-tabs";

const TODAY = "2026-12-25";
const FILLED = filledSocial(TODAY);
const EMPTY = emptySocial(TODAY);
const french = wordingOf("fr");

describe("the tabs of Social", () => {
  it("open Outings without an address and the others by name", () => {
    expect(socialTabOf(null)).toBe("outings");
    expect(socialTabOf("evenings")).toBe("evenings");
    expect(socialTabOf("unknown")).toBe("outings");
    expect(addressedSocialTab("outings")).toBeNull();
    expect(addressedSocialTab("score")).toBe("score");
  });

  it("give each tab its value, its short unit and the bars of its small chart", () => {
    const summaries = SOCIAL_TABS.map((tab) =>
      socialTabSummaryOf(tab, FILLED, englishWording),
    );

    expect(summaries.map(({ value, unit }) => `${value} ${unit}`)).toEqual([
      "1 of 2 this week",
      "4 seen · 30 d",
      "00:30 avg home · 30 d",
      "214 of 300",
    ]);
    expect(summaries[0]?.bars).toHaveLength(14);
    expect(summaries[0]?.bars.at(-1)?.strong).toBe(false);
    expect(summaries[1]?.keep).toBe("first");
    expect(summaries[1]?.bars.map(({ value }) => value)).toEqual([4, 3, 1, 1]);
    expect(summaries[2]?.bars.map(({ value }) => value)).toEqual([270, 210]);
  });

  it("show a dash without an evening and zeros without outings", () => {
    expect(socialTabSummaryOf("evenings", EMPTY, englishWording).value).toBe(
      "–",
    );
    expect(socialTabSummaryOf("outings", EMPTY, englishWording).value).toBe(
      "0",
    );
  });
});

describe("the Outings tab", () => {
  it("writes counts with their sign, the minus sign included", () => {
    expect(signedCount(3)).toBe("+3");
    expect(signedCount(0)).toBe("0");
    expect(signedCount(-2)).toBe("\u22122");
  });

  it("colors a day by its outings: zero, one, then two or more with their number", () => {
    expect(dayMarkOf(0)).toBe("zero");
    expect(dayMarkOf(1)).toBe("social-two");
    expect(dayMarkOf(3)).toBe("social-four");
    const matrix = outingsMatrixOf(FILLED, englishWording);
    expect(matrix.days).toHaveLength(91);
    expect(matrix.days.at(-1)?.key).toBe(TODAY);
    const busy = matrix.days.find(({ key }) => key === "2026-12-19");
    expect(busy).toMatchObject({
      mark: "social-four",
      number: "2",
      valueText: "2 outings",
      detail: "Lunch · Bar",
    });
    expect(matrix.days.find(({ key }) => key === "2026-12-24")?.number).toBe(
      undefined,
    );
    expect(matrix.titleFrom(matrix.days[0])).toBe(
      "Every day since 26 September",
    );
    expect(matrix.legend.entries).toHaveLength(3);
  });

  it("gives the month, the average and the busiest day, each with its period", () => {
    expect(
      outingsFiguresOf(FILLED.outings, englishWording).map(
        ({ label, value, unit, note }) => [label, value, unit, note],
      ),
    ).toEqual([
      ["This month", "5", "outings", "+2 vs the first 25 days of November"],
      ["A week · last 12 weeks", "1.8", "avg", undefined],
      ["Busiest day · 12 weeks", "Saturday", undefined, "42% of outings"],
    ]);
  });

  it("says so when the month before was not fully logged and before any week ends", () => {
    const figures = outingsFiguresOf(EMPTY.outings, englishWording);

    expect(figures.map(({ note }) => note)).toEqual([
      "November not fully logged",
      "No complete week yet",
      "No outing in 12 weeks",
    ]);
  });

  it("draws the weeks at the goal brightest and marks the current one in its bar", () => {
    const weeks = outingWeekBarsOf(FILLED, englishWording);
    const marks = weeks.bars.map(({ mark }) => mark);

    expect(marks.slice(0, 3)).toEqual([
      "social-two",
      "social-four",
      "social-four",
    ]);
    expect(weeks.bars.at(-1)).toMatchObject({
      progress: true,
      strong: true,
      valueText: "1 outing · in progress",
    });
    expect(weeks.bars.filter(({ progress }) => progress === true)).toHaveLength(
      1,
    );
    expect(weeks.scaleTop).toBe(4);
  });

  it("lists the latest outings with their people", () => {
    const [first, second] = latestOutingsOf(FILLED, englishWording);

    expect(first).toMatchObject({
      dateText: "Thu 24 Dec",
      description: "Cinema",
      peopleText: "Sarah",
    });
    expect(second?.people).toHaveLength(5);
  });
});

describe("the People tab", () => {
  it("gives every person the same color everywhere, from the id", () => {
    const bubbles = bubblePeopleOf(FILLED.people, englishWording);
    const bars = personBarsOf(FILLED.people, englishWording);

    expect(bubbles.map(({ person }) => person.id)).toEqual(
      bars.map(({ person }) => person.id),
    );
    expect(personToneOf(NORA.id)).toBe("four");
    expect(bubbles[0]?.valueText).toBe(
      "Romain · 4 outings · last seen Sat 19 Dec",
    );
  });

  it("scales the time since last seen and turns it to the warning past 30 days", () => {
    expect(quietShareOf(15)).toBe(0.25);
    expect(quietShareOf(90)).toBe(1);
    expect(quietPeopleOf(FILLED.people, englishWording)).toEqual([
      expect.objectContaining({
        daysText: "40 days ago",
        long: true,
      }),
    ]);
  });

  it("gives the most seen person and the average group, or one line without them", () => {
    expect(
      peopleFiguresOf(FILLED.people, englishWording).map(({ value }) => value),
    ).toEqual(["Romain", "2.5"]);
    expect(
      peopleFiguresOf(EMPTY.people, englishWording).map(({ note }) => note),
    ).toEqual(["Nobody named in 30 days", "No outing in 30 days"]);
  });
});

describe("the Evenings tab", () => {
  it("writes times around midnight on a clock", () => {
    expect(clockOf(30)).toBe("00:30");
    expect(clockOf(25 * 60 + 5)).toBe("01:05");
    expect(clockOf(-30)).toBe("23:30");
  });

  it("gives the average time out and the latest return with its date", () => {
    expect(homeLinesOf(FILLED.evenings, englishWording)).toEqual([
      "Out for 4 h 5 min on average",
      "Latest return 02:00, Sat 19 Dec",
    ]);
    expect(homeLinesOf(EMPTY.evenings, englishWording)).toEqual([
      "No end time in 30 days",
    ]);
  });

  it("brightens the evenings ending after 01:00", () => {
    expect(
      eveningRangesOf(FILLED.evenings, englishWording).map(({ late }) => late),
    ).toEqual([false, true]);
  });

  it("compares the nights in plain words, never as a cause", () => {
    const sleep = sleepComparisonOf(FILLED.evenings, englishWording);

    expect(
      sleep.bars.map(({ valueLabel, note }) => `${valueLabel} ${note}`),
    ).toEqual(["65 6 nights", "76 40 nights"]);
    expect(sleep.line).toBe("\u221211 points after an outing");
    expect(sleep.enough).toBe(true);
    expect(sleepComparisonOf(EMPTY.evenings, englishWording).enough).toBe(
      false,
    );
  });

  it("brightens the two busiest weekdays", () => {
    expect([...brightestIndexes([1, 0, 2, 1, 5, 9, 3])]).toEqual([5, 4]);
    expect([...brightestIndexes([0, 2, 0, 2, 0, 2, 0])]).toEqual([1, 3]);
    expect(weekdayBarsOf(EMPTY.evenings, englishWording).bars).toEqual([]);
    expect(
      weekdayBarsOf(FILLED.evenings, englishWording).bars.map(
        ({ mark }) => mark,
      ),
    ).toEqual([
      "social-two",
      "social-two",
      "social-two",
      "social-two",
      "social-four",
      "social-four",
      "social-two",
    ]);
  });

  it("gives the longest evening and the drinks in the unit of the Drinks page, with the counts in the i", () => {
    const [longest, drinks] = eveningFiguresOf(FILLED.evenings, englishWording);

    expect(longest).toMatchObject({ value: "4 h 30 min", note: "Sat 19 Dec" });
    expect(longest?.info?.text).toContain("1 outing has no end time");
    expect(drinks).toMatchObject({
      value: "3.1",
      unit: "avg",
      note: "vs 0.4 on other days",
    });
    expect(drinks?.info?.text).toBe(
      "Alcoholic drinks of the logged days: 8 days with an outing, 60 days without.",
    );
  });
});

describe("the Score tab", () => {
  it("brightens the weeks whose outings reached the goal, with no goal line", () => {
    const bars = scoreWeekBarsOf(FILLED.score, englishWording);

    expect(bars).toHaveLength(14);
    expect(bars[1]).toMatchObject({ mark: "social-four", value: 170 });
    expect(bars[0]?.mark).toBe("social-two");
    expect(bars.at(-1)?.progress).toBe(true);
  });

  it("gives the change, the weeks at goal and the share of the total score", () => {
    expect(scoreChangeOf(FILLED.score, englishWording)).toBe("+18 in 30 days");
    expect(
      scoreFiguresOf(FILLED, englishWording).map(({ value, unit, note }) => [
        value,
        unit,
        note,
      ]),
    ).toEqual([
      ["7", "of 12", undefined],
      ["33%", undefined, "of 640 points"],
    ]);
    expect(scoreFiguresOf(EMPTY, englishWording)[1]?.note).toBe(
      "No points yet",
    );
  });
});

describe("Social in French", () => {
  it("writes the tabs and the figures in French", () => {
    expect(socialTabSummaryOf("people", FILLED, french).unit).toBe(
      "vues · 30 j",
    );
    expect(outingsFiguresOf(FILLED.outings, french)[2]?.value).toBe("Samedi");
    expect(homeLinesOf(FILLED.evenings, french)[0]).toContain("en moyenne");
  });
});

describe("the figures of Social", () => {
  it("fade up only without reduced motion", () => {
    const moving = rulesOf(figureStyles).filter(({ body }) =>
      /(^|;)\s*animation\b/.test(body),
    );

    expect(moving.length).toBeGreaterThan(0);
    for (const rule of moving) {
      expect(
        rule.media.some((each) =>
          each.includes("(prefers-reduced-motion: no-preference)"),
        ),
      ).toBe(true);
    }
  });
});
