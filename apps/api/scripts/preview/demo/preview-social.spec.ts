import { describe, expect, it } from "vitest";
import {
  type CalendarDate,
  daysBetween,
  parseCalendarDate,
  unsafeCalendarDate,
} from "../../../src/domain/calendar/calendar-date.ts";
import { NEWCOMER_DAYS, generatePreviewDays } from "./preview-days.ts";
import { PREVIEW_NEWCOMER } from "./preview-texts.ts";

const TODAYS = [
  unsafeCalendarDate(2026, 12, 25),
  unsafeCalendarDate(2027, 2, 10),
  unsafeCalendarDate(2027, 6, 1),
];

function daysAgoOf(text: string, TODAY: CalendarDate): number {
  const parsed = parseCalendarDate(text);
  if (!parsed.ok) {
    throw new Error(`not a date: ${text}`);
  }
  return daysBetween(parsed.value, TODAY);
}

describe.each(TODAYS)(
  "the outings of the preview of %o, for every tab of Social",
  (TODAY) => {
    const DAYS = generatePreviewDays(TODAY);
    const OUTINGS = DAYS.flatMap((day) =>
      day.outings.map((outing) => ({
        daysAgo: daysAgoOf(day.date, TODAY),
        outing,
      })),
    );

    it("bring at least eight people over the last 30 days, some of them several times", () => {
      const counts = new Map<string, number>();
      for (const { daysAgo, outing } of OUTINGS) {
        if (daysAgo < 30) {
          for (const name of outing.people) {
            counts.set(name, (counts.get(name) ?? 0) + 1);
          }
        }
      }

      expect(counts.size).toBeGreaterThanOrEqual(8);
      expect(Math.max(...counts.values())).toBeGreaterThanOrEqual(3);
    });

    it("bring a newcomer seen for the first time in the last weeks only", () => {
      const withNewcomer = OUTINGS.filter(({ outing }) =>
        outing.people.includes(PREVIEW_NEWCOMER),
      );

      expect(withNewcomer.length).toBeGreaterThan(0);
      expect(withNewcomer.every(({ daysAgo }) => daysAgo < NEWCOMER_DAYS)).toBe(
        true,
      );
    });

    it("hold evenings ending after midnight and outings without an end time", () => {
      const pastMidnight = OUTINGS.filter(
        ({ outing }) =>
          outing.start !== null &&
          outing.end !== null &&
          outing.end < outing.start,
      );

      expect(pastMidnight.length).toBeGreaterThan(0);
      expect(
        pastMidnight.some(({ outing }) => (outing.end ?? "") > "01:00"),
      ).toBe(true);
      expect(OUTINGS.some(({ outing }) => outing.end === null)).toBe(true);
    });

    it("keep at least five outing days and five other days in the last 90 days", () => {
      const outingDays = DAYS.filter(
        (day) => daysAgoOf(day.date, TODAY) < 90 && day.outings.length > 0,
      );
      const otherDays = DAYS.filter(
        (day) => daysAgoOf(day.date, TODAY) < 90 && day.outings.length === 0,
      );

      expect(outingDays.length).toBeGreaterThanOrEqual(5);
      expect(otherDays.length).toBeGreaterThanOrEqual(5);
    });
  },
);
