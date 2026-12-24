import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../calendar/calendar-date.js";
import {
  EVENT_NOTES_MAX_LENGTH,
  EVENT_TITLE_MAX_LENGTH,
  type EventDraft,
  createEventDetails,
} from "./event.js";

function draft(overrides: Partial<EventDraft> = {}): EventDraft {
  return {
    calendarId: 1,
    title: "Team meeting",
    notes: null,
    allDay: false,
    dayOff: false,
    startDate: "2026-11-16",
    startTime: "10:00",
    endDate: "2026-11-16",
    endTime: "11:00",
    recurrence: null,
    ...overrides,
  };
}

function allDay(overrides: Partial<EventDraft> = {}): EventDraft {
  return draft({ allDay: true, startTime: null, endTime: null, ...overrides });
}

function issuesOf(overrides: EventDraft) {
  const result = createEventDetails(overrides);
  return result.ok
    ? []
    : result.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }));
}

describe("a timed event", () => {
  it("holds its dates and its minutes of the day", () => {
    expect(createEventDetails(draft())).toEqual({
      ok: true,
      value: {
        calendarId: 1,
        title: "Team meeting",
        notes: null,
        allDay: false,
        dayOff: false,
        startDate: unsafeCalendarDate(2026, 11, 16),
        startMinute: 600,
        endDate: unsafeCalendarDate(2026, 11, 16),
        endMinute: 660,
        recurrence: null,
      },
    });
  });

  it("trims its title and its notes, and drops empty notes", () => {
    const created = createEventDetails(
      draft({ title: "  Dinner at Mum's ", notes: "  Bring wine " }),
    );

    expect(created.ok && created.value.title).toBe("Dinner at Mum's");
    expect(created.ok && created.value.notes).toBe("Bring wine");
    expect(createEventDetails(draft({ notes: "   " }))).toMatchObject({
      value: { notes: null },
    });
  });

  it("may end on a later day, even earlier in the day than it started", () => {
    const created = createEventDetails(
      draft({ startTime: "22:00", endDate: "2026-11-17", endTime: "02:00" }),
    );

    expect(created.ok && created.value.endMinute).toBe(120);
  });

  it("may end at midnight of the next day", () => {
    expect(
      createEventDetails(
        draft({ startTime: "20:00", endDate: "2026-11-17", endTime: "00:00" }),
      ).ok,
    ).toBe(true);
  });

  it("needs both times", () => {
    expect(issuesOf(draft({ startTime: null, endTime: null }))).toEqual([
      { path: "startTime", message: "a timed event needs this time" },
      { path: "endTime", message: "a timed event needs this time" },
    ]);
  });

  it("must end after it starts", () => {
    const afterTheStart = [
      { path: "endTime", message: "must be after the start" },
    ];

    expect(issuesOf(draft({ endTime: "10:00" }))).toEqual(afterTheStart);
    expect(issuesOf(draft({ endTime: "09:59" }))).toEqual(afterTheStart);
    expect(issuesOf(draft({ endDate: "2026-11-15" }))).toEqual([
      { path: "endDate", message: "must not be before the start date" },
    ]);
  });

  it("refuses times that do not exist", () => {
    expect(
      issuesOf(draft({ startTime: "24:00" })).map((issue) => issue.path),
    ).toEqual(["startTime"]);
  });
});

describe("a day off", () => {
  it("is an all-day event marked as a day off", () => {
    expect(
      createEventDetails(
        allDay({ title: "Leave", dayOff: true, endDate: "2026-11-18" }),
      ),
    ).toMatchObject({ ok: true, value: { allDay: true, dayOff: true } });
  });

  it("is refused on a timed event", () => {
    expect(issuesOf(draft({ dayOff: true }))).toEqual([
      { path: "dayOff", message: "a day off is an all-day event" },
    ]);
  });
});

describe("an all-day event", () => {
  it("holds inclusive dates and no minutes", () => {
    expect(
      createEventDetails(allDay({ title: "Trip", endDate: "2026-11-18" })),
    ).toMatchObject({
      ok: true,
      value: {
        allDay: true,
        startDate: unsafeCalendarDate(2026, 11, 16),
        startMinute: null,
        endDate: unsafeCalendarDate(2026, 11, 18),
        endMinute: null,
      },
    });
  });

  it("refuses times", () => {
    expect(
      issuesOf(draft({ allDay: true, startTime: "10:00", endTime: "11:00" })),
    ).toEqual([
      { path: "startTime", message: "a start time belongs to a timed event" },
      { path: "endTime", message: "an end time belongs to a timed event" },
    ]);
  });

  it("must not end before it starts", () => {
    expect(issuesOf(allDay({ endDate: "2026-11-15" }))).toEqual([
      { path: "endDate", message: "must not be before the start date" },
    ]);
  });
});

describe("the bounds of an event", () => {
  it("lasts at most 31 days", () => {
    expect(createEventDetails(allDay({ endDate: "2026-12-17" })).ok).toBe(true);
    expect(issuesOf(allDay({ endDate: "2026-12-18" }))).toEqual([
      {
        path: "endDate",
        message: "must be at most 31 days after the start date",
      },
    ]);
  });

  it("needs a title of 1 to 120 characters", () => {
    const message = "must be between 1 and 120 characters";

    expect(issuesOf(draft({ title: "   " }))).toEqual([
      { path: "title", message },
    ]);
    expect(
      issuesOf(draft({ title: "x".repeat(EVENT_TITLE_MAX_LENGTH + 1) })),
    ).toEqual([{ path: "title", message }]);
    expect(
      createEventDetails(draft({ title: "x".repeat(EVENT_TITLE_MAX_LENGTH) }))
        .ok,
    ).toBe(true);
  });

  it("keeps notes within 2000 characters", () => {
    expect(
      issuesOf(draft({ notes: "x".repeat(EVENT_NOTES_MAX_LENGTH + 1) })),
    ).toEqual([{ path: "notes", message: "must be at most 2000 characters" }]);
  });

  it("needs a calendar and existing dates", () => {
    expect(
      issuesOf(
        draft({ calendarId: 0, startDate: "2026-02-30", endDate: "nonsense" }),
      ).map((issue) => issue.path),
    ).toEqual(["calendarId", "startDate", "endDate"]);
  });
});

describe("the recurrence of an event", () => {
  it("is validated with the event, under its own path", () => {
    expect(
      createEventDetails(
        allDay({
          title: "Anne's birthday",
          recurrence: { frequency: "yearly", interval: 1, until: null },
        }),
      ),
    ).toMatchObject({
      ok: true,
      value: { recurrence: { frequency: "yearly", interval: 1, until: null } },
    });
    expect(
      issuesOf(
        draft({
          recurrence: { frequency: "weekly", interval: 1, until: "2026-11-15" },
        }),
      ),
    ).toEqual([
      {
        path: "recurrence.until",
        message: "must not be before the start date",
      },
    ]);
  });

  it("reports every problem at once", () => {
    expect(
      issuesOf(
        draft({
          title: "",
          endTime: "09:00",
          recurrence: { frequency: "weekly", interval: 0, until: null },
        }),
      ).map((issue) => issue.path),
    ).toEqual(["title", "recurrence.interval", "endTime"]);
  });
});
