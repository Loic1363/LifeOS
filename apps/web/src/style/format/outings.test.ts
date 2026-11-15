import { describe, expect, it } from "vitest";
import {
  formatCompany,
  formatOutingCount,
  formatOutingDetail,
  formatOutingLine,
  formatOutingTimes,
  formatOutingsSummary,
  formatPeopleList,
  formatPersonSeen,
  formatWeeklyHabit,
  formatWeeklyTarget,
  type OutingTexts,
} from "./outings";

const SHOPPING: OutingTexts = {
  description: "Shopping at Rive Gauche",
  start: "13:00",
  end: "16:00",
  endsNextDay: false,
  people: ["Romain"],
};

describe("outing counts and people", () => {
  it("counts outings and says when there is none", () => {
    expect(formatOutingCount(0)).toBe("No outing");
    expect(formatOutingCount(1)).toBe("1 outing");
    expect(formatOutingCount(2)).toBe("2 outings");
  });

  it("lists people as plain text separated by commas", () => {
    expect(formatPeopleList(["Romain", "Sarah"])).toBe("Romain, Sarah");
    expect(formatCompany(["Romain", "Sarah"])).toBe("with Romain, Sarah");
    expect(formatCompany([])).toBeNull();
  });

  it("summarises the outings of a day with the people seen", () => {
    expect(formatOutingsSummary(2, ["Romain", "Sarah"])).toBe(
      "2 outings · Romain, Sarah",
    );
    expect(formatOutingsSummary(1, [])).toBe("1 outing");
    expect(formatOutingsSummary(0, [])).toBe("No outing");
  });

  it("gives a person seen with a number of outings", () => {
    expect(formatPersonSeen("Romain", 4)).toBe("Romain · 4");
  });
});

describe("outing times", () => {
  it("gives the range, the start alone, or nothing", () => {
    expect(formatOutingTimes("13:00", "16:00", false)).toBe("13:00–16:00");
    expect(formatOutingTimes("22:00", null, false)).toBe("from 22:00");
    expect(formatOutingTimes(null, null, false)).toBeNull();
  });

  it("says when the outing ends on the next day", () => {
    expect(formatOutingTimes("22:00", "01:30", true)).toBe(
      "22:00–01:30, ends next day",
    );
  });
});

describe("an outing as one line", () => {
  it("joins the description, the times and the people", () => {
    expect(formatOutingLine(SHOPPING)).toBe(
      "Shopping at Rive Gauche, 13:00–16:00 · with Romain",
    );
  });

  it("leaves out what is missing", () => {
    expect(
      formatOutingLine({ ...SHOPPING, start: null, end: null, people: [] }),
    ).toBe("Shopping at Rive Gauche");
    expect(formatOutingLine({ ...SHOPPING, end: null, people: [] })).toBe(
      "Shopping at Rive Gauche, from 13:00",
    );
    expect(formatOutingLine({ ...SHOPPING, start: null, end: null })).toBe(
      "Shopping at Rive Gauche · with Romain",
    );
  });

  it("gives the times and the people apart from the description", () => {
    expect(formatOutingDetail(SHOPPING)).toBe("13:00–16:00 · with Romain");
    expect(
      formatOutingDetail({ ...SHOPPING, start: null, end: null, people: [] }),
    ).toBeNull();
  });
});

describe("weekly habits", () => {
  it("names what was counted over the window and the weekly target", () => {
    expect(formatWeeklyHabit("englishEpisodes", 14, 5, 30)).toBe(
      "14 episodes in 30 days · 5 a week",
    );
    expect(formatWeeklyHabit("reading", 214, 100, 30)).toBe(
      "214 pages in 30 days · 100 a week",
    );
    expect(formatWeeklyHabit("vocabulary", 1, 30, 30)).toBe(
      "1 meaning in 30 days · 30 a week",
    );
    expect(formatWeeklyHabit("gym", 7, 3, 30)).toBe(
      "7 sessions in 30 days · 3 a week",
    );
    expect(formatWeeklyHabit("outings", 7, 2, 30)).toBe(
      "7 outings in 30 days · 2 a week",
    );
  });

  it("gives a weekly target on its own", () => {
    expect(formatWeeklyTarget("englishEpisodes", 5)).toBe("5 episodes a week");
    expect(formatWeeklyTarget("outings", 1)).toBe("1 outing a week");
  });
});
