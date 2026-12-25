import { describe, expect, it } from "vitest";
import { socialOuting } from "../../../test/social-outings.js";
import {
  addDays,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  hasEnd,
  latestFirst,
  outingsIn,
  periodEndingOn,
  spanOfLogDay,
  startOfLogDay,
} from "./social-outing.js";

const FRIDAY = unsafeCalendarDate(2026, 12, 25);

describe("spanOfLogDay", () => {
  it("keeps an evening that ends before midnight", () => {
    expect(
      spanOfLogDay(socialOuting(FRIDAY, { start: "19:00", end: "23:30" })),
    ).toEqual({ from: 1140, to: 1410 });
  });

  it("places an end after midnight on the next day", () => {
    expect(
      spanOfLogDay(socialOuting(FRIDAY, { start: "22:00", end: "02:00" })),
    ).toEqual({ from: 1320, to: 1560 });
  });

  it("moves an outing that starts before 05:00 to the next calendar date", () => {
    const late = socialOuting(FRIDAY, { start: "01:00", end: "03:30" });

    expect(spanOfLogDay(late)).toEqual({ from: 1500, to: 1650 });
    expect(startOfLogDay(late)).toBe(1500);
  });

  it("keeps an outing that starts at 05:00 on its own date", () => {
    expect(startOfLogDay(socialOuting(FRIDAY, { start: "05:00" }))).toBe(300);
    expect(startOfLogDay(socialOuting(FRIDAY, { start: "04:59" }))).toBe(1739);
  });

  it("has no span without an end or without times", () => {
    const startOnly = socialOuting(FRIDAY, { start: "20:00" });

    expect(spanOfLogDay(startOnly)).toBeNull();
    expect(hasEnd(startOnly)).toBe(false);
    expect(spanOfLogDay(socialOuting(FRIDAY))).toBeNull();
    expect(startOfLogDay(socialOuting(FRIDAY))).toBeNull();
  });
});

describe("periods and order", () => {
  it("covers the days ending on the date", () => {
    const period = periodEndingOn(FRIDAY, 30);

    expect(formatCalendarDate(period.from)).toBe("2026-11-26");
    expect(formatCalendarDate(period.to)).toBe("2026-12-25");
  });

  it("keeps the outings of the period, edges included", () => {
    const period = periodEndingOn(FRIDAY, 7);
    const outings = [
      socialOuting(addDays(FRIDAY, -7)),
      socialOuting(addDays(FRIDAY, -6)),
      socialOuting(FRIDAY),
      socialOuting(addDays(FRIDAY, 1)),
    ];

    expect(outingsIn(outings, period).map(({ date }) => date)).toEqual([
      addDays(FRIDAY, -6),
      FRIDAY,
    ]);
  });

  it("orders the latest first, by day then by position", () => {
    const outings = [
      socialOuting(addDays(FRIDAY, -1), { description: "Bar" }),
      socialOuting(FRIDAY, { position: 0, description: "Lunch" }),
      socialOuting(FRIDAY, { position: 1, description: "Concert" }),
    ];

    expect(latestFirst(outings).map(({ description }) => description)).toEqual([
      "Concert",
      "Lunch",
      "Bar",
    ]);
  });
});
