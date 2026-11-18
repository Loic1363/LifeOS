import { describe, expect, it } from "vitest";
import {
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../calendar/calendar-date.js";
import { amountText, leadsWithAmount, missionName } from "./mission.js";
import {
  evaluablePeriodStarts,
  evaluationWindow,
  hasStarted,
  isWithin,
  lastEvaluableDay,
  periodEndOf,
  periodKeyOf,
  periodOfKey,
  periodStartOf,
  previousPeriodStart,
} from "./mission-period.js";

const MONDAY = unsafeCalendarDate(2026, 11, 16);
const TUESDAY = unsafeCalendarDate(2026, 11, 17);
const WEDNESDAY = unsafeCalendarDate(2026, 11, 18);
const SUNDAY = unsafeCalendarDate(2026, 11, 22);
const NEXT_MONDAY = unsafeCalendarDate(2026, 11, 23);
const NEXT_TUESDAY = unsafeCalendarDate(2026, 11, 24);
const LONG_AGO = unsafeCalendarDate(2026, 1, 1);

function texts(dates: readonly { year: number; month: number; day: number }[]) {
  return dates.map(formatCalendarDate);
}

describe("a mission period", () => {
  it("is the log day itself, or the ISO week from Monday to Sunday", () => {
    expect(periodStartOf("day", TUESDAY)).toEqual(TUESDAY);
    expect(periodEndOf("day", TUESDAY)).toEqual(TUESDAY);
    expect(periodStartOf("week", SUNDAY)).toEqual(MONDAY);
    expect(periodEndOf("week", MONDAY)).toEqual(SUNDAY);
  });

  it("is named by its date, or by its ISO week", () => {
    expect(periodKeyOf("day", TUESDAY)).toBe("2026-11-17");
    expect(periodKeyOf("week", MONDAY)).toBe("2026-W47");
    expect(periodKeyOf("week", unsafeCalendarDate(2026, 12, 28))).toBe(
      "2026-W53",
    );
    expect(periodOfKey("2026-11-17")).toBe("day");
    expect(periodOfKey("2026-W47")).toBe("week");
  });

  it("follows the period before it", () => {
    expect(previousPeriodStart("day", TUESDAY)).toEqual(MONDAY);
    expect(texts([previousPeriodStart("week", MONDAY)])).toEqual([
      "2026-11-09",
    ]);
  });

  it("holds its first and its last day", () => {
    const week = { from: MONDAY, to: SUNDAY };

    expect(isWithin(MONDAY, week)).toBe(true);
    expect(isWithin(SUNDAY, week)).toBe(true);
    expect(isWithin(NEXT_MONDAY, week)).toBe(false);
  });
});

describe("the grace of a period", () => {
  it("keeps a day evaluable on the next log day, a week through its Monday", () => {
    expect(lastEvaluableDay("day", TUESDAY)).toEqual(WEDNESDAY);
    expect(lastEvaluableDay("week", MONDAY)).toEqual(NEXT_MONDAY);
  });

  it("evaluates yesterday and today", () => {
    expect(texts(evaluablePeriodStarts("day", WEDNESDAY, LONG_AGO))).toEqual([
      "2026-11-17",
      "2026-11-18",
    ]);
  });

  it("evaluates last week on Monday only", () => {
    expect(texts(evaluablePeriodStarts("week", NEXT_MONDAY, LONG_AGO))).toEqual(
      ["2026-11-16", "2026-11-23"],
    );
    expect(
      texts(evaluablePeriodStarts("week", NEXT_TUESDAY, LONG_AGO)),
    ).toEqual(["2026-11-23"]);
  });
});

describe("the start of the missions", () => {
  it("has no period before the start day", () => {
    expect(texts(evaluablePeriodStarts("day", TUESDAY, TUESDAY))).toEqual([
      "2026-11-17",
    ]);
    expect(
      texts(evaluablePeriodStarts("week", NEXT_MONDAY, NEXT_MONDAY)),
    ).toEqual(["2026-11-23"]);
    expect(hasStarted("day", MONDAY, TUESDAY)).toBe(false);
    expect(hasStarted("day", TUESDAY, TUESDAY)).toBe(true);
  });

  it("keeps the week that holds the start day, counted from that day", () => {
    expect(hasStarted("week", MONDAY, WEDNESDAY)).toBe(true);
    expect(evaluationWindow("week", MONDAY, WEDNESDAY)).toEqual({
      from: WEDNESDAY,
      to: SUNDAY,
    });
    expect(evaluationWindow("week", NEXT_MONDAY, WEDNESDAY).from).toEqual(
      NEXT_MONDAY,
    );
    expect(evaluationWindow("day", TUESDAY, LONG_AGO)).toEqual({
      from: TUESDAY,
      to: TUESDAY,
    });
  });
});

describe("a mission name", () => {
  it("takes its amount, grouped by thousands", () => {
    expect(missionName("{n} push-ups", 30)).toBe("30 push-ups");
    expect(missionName("{n} steps", 8000)).toBe("8,000 steps");
    expect(missionName("{n} km run", 22.5)).toBe("22.5 km run");
    expect(amountText(60000)).toBe("60,000");
  });

  it("drops the plural for one", () => {
    expect(missionName("{n} outing{s}", 1)).toBe("1 outing");
    expect(missionName("{n} outing{s}", 2)).toBe("2 outings");
  });

  it("stays as written without a place for the amount", () => {
    expect(missionName("A gym session", 1)).toBe("A gym session");
  });

  it("knows whether it leads with its amount", () => {
    expect(leadsWithAmount("30 push-ups", 30)).toBe(true);
    expect(leadsWithAmount("Weight logged on 5 days", 5)).toBe(false);
    expect(leadsWithAmount("300 seconds of plank", 30)).toBe(false);
  });
});
