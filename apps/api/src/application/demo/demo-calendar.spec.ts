import { describe, expect, it } from "vitest";
import {
  type CalendarDate,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { eventOccurrences } from "../../domain/calendars/event-occurrences.js";
import { createEventDetails } from "../../domain/calendars/event.js";
import {
  type Occurrence,
  occurrencesWithin,
} from "../../domain/calendars/occurrence.js";
import { generateDemoCalendar } from "./demo-calendar.js";

const SATURDAY = unsafeCalendarDate(2026, 11, 14);
const WEEK_START = unsafeCalendarDate(2026, 11, 9);
const WEEK_END = unsafeCalendarDate(2026, 11, 15);

function occurrencesBetween(
  today: CalendarDate,
  from: CalendarDate,
  to: CalendarDate,
): readonly Occurrence[] {
  const occurrences = generateDemoCalendar(today).events.flatMap(
    (draft, position) => {
      const details = createEventDetails({ ...draft, calendarId: 1 });
      if (!details.ok) {
        throw new Error(`The demo event ${draft.title} is invalid`);
      }
      return eventOccurrences({ ...details.value, id: position + 1 }, from, to);
    },
  );
  return occurrencesWithin(occurrences, from, to);
}

function titlesOn(date: CalendarDate): readonly string[] {
  return occurrencesBetween(SATURDAY, date, date).map(
    (occurrence) => occurrence.title,
  );
}

describe("generateDemoCalendar", () => {
  it('fills "My calendar" alone, with every source and seventeen events', () => {
    const calendar = generateDemoCalendar(SATURDAY);

    expect(calendar.details).toEqual({
      name: "My calendar",
      color: "sleep",
      visible: true,
      sources: {
        belgianHolidays: true,
        runs: true,
        outings: true,
        workouts: true,
      },
    });
    expect(calendar.events).toHaveLength(17);
  });

  it("holds one day off, on the Friday of the week before", () => {
    const daysOff = generateDemoCalendar(SATURDAY).events.filter(
      ({ dayOff }) => dayOff,
    );

    expect(
      daysOff.map(({ title, allDay, startDate, endDate }) => [
        title,
        allDay,
        startDate,
        endDate,
      ]),
    ).toEqual([["Day off", true, "2026-11-06", "2026-11-06"]]);
  });

  it("is deterministic for the same today, and the same for every day of a week", () => {
    expect(generateDemoCalendar(SATURDAY)).toEqual(
      generateDemoCalendar(SATURDAY),
    );
    expect(generateDemoCalendar(WEEK_START)).toEqual(
      generateDemoCalendar(WEEK_END),
    );
  });

  it("produces events the domain rules accept", () => {
    for (const draft of generateDemoCalendar(SATURDAY).events) {
      expect(createEventDetails({ ...draft, calendarId: 1 }).ok).toBe(true);
    }
  });

  it("holds meetings, a yearly birthday, an overlap and a trip of several days in the current week", () => {
    expect(titlesOn(unsafeCalendarDate(2026, 11, 9))).toEqual([
      "Team meeting",
      "Workshop",
    ]);
    expect(titlesOn(unsafeCalendarDate(2026, 11, 12))).toEqual([
      "Tom's birthday",
      "Site visit",
      "Budget review",
      "Supplier call",
      "Gym",
    ]);
    expect(titlesOn(unsafeCalendarDate(2026, 11, 14))).toEqual([
      "Weekend in the Ardennes",
    ]);
  });

  it("overlaps three events on the Thursday afternoon", () => {
    const thursday = unsafeCalendarDate(2026, 11, 12);
    const afternoon = occurrencesBetween(SATURDAY, thursday, thursday).filter(
      (occurrence) =>
        (occurrence.startMinute ?? 0) < 870 &&
        (occurrence.endMinute ?? 0) > 840,
    );

    expect(afternoon.map((occurrence) => occurrence.title).sort()).toEqual([
      "Budget review",
      "Site visit",
      "Supplier call",
    ]);
  });

  it("repeats the series before and after the current week", () => {
    const meetings = occurrencesBetween(
      SATURDAY,
      unsafeCalendarDate(2026, 10, 1),
      unsafeCalendarDate(2026, 12, 31),
    ).filter((occurrence) => occurrence.title === "Team meeting");

    expect(meetings.length).toBeGreaterThan(10);
    expect(formatCalendarDate(meetings[0]?.startDate ?? SATURDAY)).toBe(
      "2026-10-05",
    );
  });

  it("puts the monthly report on the last day of shorter months and a birthday on 28 February", () => {
    expect(titlesOn(unsafeCalendarDate(2026, 11, 30))).toContain(
      "Monthly report",
    );
    expect(titlesOn(unsafeCalendarDate(2027, 2, 28))).toEqual(
      expect.arrayContaining(["Monthly report", "Anne's birthday"]),
    );
    expect(titlesOn(unsafeCalendarDate(2028, 2, 29))).toContain(
      "Anne's birthday",
    );
  });
});
