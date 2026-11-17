import { describe, expect, it } from "vitest";
import {
  type CalendarDate,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  ACHIEVEMENT_TIERS,
  TIER_XP,
  dailyXpOf,
  daysToFreeze,
  lastFreezableDay,
  pendingDays,
  tierRank,
} from "./experience.js";

const WEDNESDAY = unsafeCalendarDate(2026, 11, 18);

function texts(dates: readonly CalendarDate[]): readonly string[] {
  return dates.map(formatCalendarDate);
}

describe("dailyXpOf", () => {
  it("is the score divided by ten, rounded down", () => {
    expect(dailyXpOf(841)).toBe(84);
    expect(dailyXpOf(849)).toBe(84);
    expect(dailyXpOf(850)).toBe(85);
    expect(dailyXpOf(9)).toBe(0);
  });

  it("stays between 0 and 100", () => {
    expect(dailyXpOf(0)).toBe(0);
    expect(dailyXpOf(1000)).toBe(100);
    expect(dailyXpOf(1200)).toBe(100);
    expect(dailyXpOf(-5)).toBe(0);
  });
});

describe("tier experience", () => {
  it("gives 50, 100, 200, 400 and 800 from bronze to diamond", () => {
    expect(ACHIEVEMENT_TIERS.map((tier) => TIER_XP[tier])).toEqual([
      50, 100, 200, 400, 800,
    ]);
  });

  it("ranks the tiers from 1 to 5", () => {
    expect(ACHIEVEMENT_TIERS.map(tierRank)).toEqual([1, 2, 3, 4, 5]);
  });
});

describe("freezing", () => {
  it("freezes a day once the second 05:00 after it has passed", () => {
    expect(formatCalendarDate(lastFreezableDay(WEDNESDAY))).toBe("2026-11-16");
  });

  it("backfills from the first day with data when nothing is frozen", () => {
    expect(
      texts(daysToFreeze(null, unsafeCalendarDate(2026, 11, 13), WEDNESDAY)),
    ).toEqual(["2026-11-13", "2026-11-14", "2026-11-15", "2026-11-16"]);
  });

  it("continues after the last frozen day", () => {
    expect(
      texts(
        daysToFreeze(
          unsafeCalendarDate(2026, 11, 14),
          unsafeCalendarDate(2025, 10, 20),
          WEDNESDAY,
        ),
      ),
    ).toEqual(["2026-11-15", "2026-11-16"]);
  });

  it("never freezes a day twice, nor yesterday or today", () => {
    expect(
      daysToFreeze(
        unsafeCalendarDate(2026, 11, 16),
        unsafeCalendarDate(2025, 10, 20),
        WEDNESDAY,
      ),
    ).toEqual([]);
  });

  it("freezes nothing without data", () => {
    expect(daysToFreeze(null, null, WEDNESDAY)).toEqual([]);
  });

  it("freezes nothing when the first day with data is too recent", () => {
    expect(
      daysToFreeze(null, unsafeCalendarDate(2026, 11, 17), WEDNESDAY),
    ).toEqual([]);
  });
});

describe("pendingDays", () => {
  it("are yesterday and today once the earlier days are frozen", () => {
    expect(
      texts(
        pendingDays(
          unsafeCalendarDate(2026, 11, 16),
          unsafeCalendarDate(2025, 10, 20),
          WEDNESDAY,
        ),
      ),
    ).toEqual(["2026-11-17", "2026-11-18"]);
  });

  it("leave out days that the next run will freeze", () => {
    expect(
      texts(
        pendingDays(
          unsafeCalendarDate(2026, 11, 10),
          unsafeCalendarDate(2025, 10, 20),
          WEDNESDAY,
        ),
      ),
    ).toEqual(["2026-11-17", "2026-11-18"]);
  });

  it("start at the first day with data", () => {
    expect(texts(pendingDays(null, WEDNESDAY, WEDNESDAY))).toEqual([
      "2026-11-18",
    ]);
  });

  it("are today alone without any data", () => {
    expect(texts(pendingDays(null, null, WEDNESDAY))).toEqual(["2026-11-18"]);
  });
});
