import type { CalendarEvent } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  draftErrors,
  draftOfEvent,
  isIntervalText,
  newEventDraft,
  repeatSummary,
  sameDraft,
  toEventErrors,
  toEventInput,
  whenSummary,
  withAllDay,
  withStart,
  type EventDraft,
} from "./event-draft";

const TIMED = newEventDraft({ date: "2026-11-16", minute: 600 }, 2);

function draft(overrides: Partial<EventDraft>): EventDraft {
  return { ...TIMED, title: "Team meeting", ...overrides };
}

const STORED: CalendarEvent = {
  id: 7,
  calendarId: 1,
  title: "Anne's birthday",
  notes: "Call her",
  allDay: true,
  dayOff: false,
  startDate: "2024-02-29",
  startTime: null,
  endDate: "2024-02-29",
  endTime: null,
  recurrence: { frequency: "yearly", interval: 1, until: null },
};

describe("a new event", () => {
  it("lasts one hour from the clicked time, in the given calendar", () => {
    expect(TIMED).toEqual({
      title: "",
      calendarId: 2,
      allDay: false,
      dayOff: false,
      startDate: "2026-11-16",
      startTime: "10:00",
      endDate: "2026-11-16",
      endTime: "11:00",
      repeat: "never",
      interval: "1",
      until: "",
      notes: "",
    });
  });

  it("ends on the next day when it starts in the last hour", () => {
    expect(
      newEventDraft({ date: "2026-11-16", minute: 1410 }, 2),
    ).toMatchObject({
      startTime: "23:30",
      endDate: "2026-11-17",
      endTime: "00:30",
    });
  });

  it("is an all-day event without a clicked time", () => {
    expect(
      newEventDraft({ date: "2026-11-16", minute: null }, null),
    ).toMatchObject({
      calendarId: null,
      allDay: true,
      startTime: "",
      endDate: "2026-11-16",
      endTime: "",
    });
  });
});

describe("a stored event", () => {
  it("becomes a draft and back, unchanged", () => {
    const edited = draftOfEvent(STORED);

    expect(edited).toMatchObject({
      title: "Anne's birthday",
      allDay: true,
      startTime: "",
      repeat: "yearly",
      interval: "1",
      until: "",
      notes: "Call her",
    });
    expect({ id: STORED.id, ...toEventInput(edited) }).toEqual(STORED);
  });

  it("sends trimmed text, no empty notes and no times for an all-day event", () => {
    expect(
      toEventInput(
        draft({
          title: "  Trip ",
          notes: "   ",
          allDay: true,
          repeat: "weekly",
          interval: "2",
          until: "2027-06-30",
        }),
      ),
    ).toEqual({
      calendarId: 2,
      title: "Trip",
      notes: null,
      allDay: true,
      dayOff: false,
      startDate: "2026-11-16",
      startTime: null,
      endDate: "2026-11-16",
      endTime: null,
      recurrence: { frequency: "weekly", interval: 2, until: "2027-06-30" },
    });
  });

  it("keeps a day off on an all-day event only", () => {
    const leave = draft({ allDay: true, dayOff: true });

    expect(toEventInput(leave).dayOff).toBe(true);
    expect(draftOfEvent({ ...STORED, dayOff: true }).dayOff).toBe(true);
    expect(toEventInput({ ...leave, allDay: false }).dayOff).toBe(false);
    expect(whenSummary(leave)).toMatch(/ · All day · Day off$/);
  });

  it("cannot be sent without a calendar", () => {
    expect(() => toEventInput(draft({ calendarId: null }))).toThrow(
      /needs a calendar/,
    );
  });
});

describe("the checks before saving", () => {
  it("accepts a complete event", () => {
    expect(draftErrors(draft({}))).toEqual({});
  });

  it("asks for a title, a calendar, dates and times", () => {
    expect(
      draftErrors(
        draft({
          title: " ",
          calendarId: null,
          startDate: "",
          endDate: "",
          startTime: "",
          endTime: "",
        }),
      ),
    ).toEqual({
      title: "Give the event a title",
      calendarId: "Choose a calendar",
      startDate: "Choose a date",
      endDate: "Choose a date",
      startTime: "Choose a time",
      endTime: "Choose a time",
    });
  });

  it("wants the end after the start", () => {
    expect(draftErrors(draft({ endTime: "10:00" }))).toEqual({
      endTime: "Must be after the start",
    });
    expect(draftErrors(draft({ endDate: "2026-11-15" }))).toEqual({
      endDate: "Must not be before the start",
    });
    expect(
      draftErrors(draft({ endDate: "2026-11-17", endTime: "02:00" })),
    ).toEqual({});
    expect(
      draftErrors(draft({ allDay: true, startTime: "", endTime: "" })),
    ).toEqual({});
  });

  it("keeps an event within 31 days", () => {
    expect(draftErrors(draft({ endDate: "2026-12-17" }))).toEqual({});
    expect(draftErrors(draft({ endDate: "2026-12-18" }))).toEqual({
      endDate: "At most 31 days after the start",
    });
  });

  it("checks the interval and the until date of a repeated event only", () => {
    expect(draftErrors(draft({ interval: "", until: "2026-11-01" }))).toEqual(
      {},
    );
    expect(
      draftErrors(
        draft({ repeat: "weekly", interval: "", until: "2026-11-15" }),
      ),
    ).toEqual({
      interval: "A whole number from 1 to 99",
      until: "Must not be before the start",
    });
    expect(
      draftErrors(draft({ repeat: "weekly", interval: "0" })),
    ).toHaveProperty("interval");
    expect(
      draftErrors(
        draft({ repeat: "weekly", interval: "99", until: "2026-11-16" }),
      ),
    ).toEqual({});
  });

  it("accepts up to two digits as an interval", () => {
    expect(isIntervalText("")).toBe(true);
    expect(isIntervalText("12")).toBe(true);
    expect(isIntervalText("123")).toBe(false);
    expect(isIntervalText("1.5")).toBe(false);
  });

  it("puts each issue of the API under its field, the others on the form", () => {
    expect(
      toEventErrors([
        { path: "title", message: "must be between 1 and 120 characters" },
        {
          path: "recurrence.until",
          message: "must not be before the start date",
        },
        { path: "recurrence.interval", message: "must be a whole number" },
        { path: "calendarId", message: "must be an existing calendar" },
        { path: "", message: "something else" },
      ]),
    ).toEqual({
      title: "must be between 1 and 120 characters",
      until: "must not be before the start date",
      interval: "must be a whole number",
      calendarId: "must be an existing calendar",
      form: "something else",
    });
  });
});

describe("moving the start", () => {
  it("moves the end by the same amount", () => {
    expect(withStart(draft({}), { startTime: "14:30" })).toMatchObject({
      startTime: "14:30",
      endDate: "2026-11-16",
      endTime: "15:30",
    });
    expect(withStart(draft({}), { startDate: "2026-11-20" })).toMatchObject({
      startDate: "2026-11-20",
      endDate: "2026-11-20",
      endTime: "11:00",
    });
  });

  it("carries the end over midnight", () => {
    expect(withStart(draft({}), { startTime: "23:30" })).toMatchObject({
      endDate: "2026-11-17",
      endTime: "00:30",
    });
  });

  it("keeps the days of an all-day event", () => {
    expect(
      withStart(
        draft({
          allDay: true,
          startTime: "",
          endTime: "",
          endDate: "2026-11-18",
        }),
        { startDate: "2026-11-20" },
      ),
    ).toMatchObject({
      startDate: "2026-11-20",
      endDate: "2026-11-22",
      endTime: "",
    });
  });

  it("leaves the end alone while the start is being cleared", () => {
    expect(withStart(draft({}), { startTime: "" })).toMatchObject({
      startTime: "",
      endTime: "11:00",
    });
  });
});

describe("switching between timed and all day", () => {
  it("drops the times for an all-day event", () => {
    expect(withAllDay(draft({}), true)).toMatchObject({
      allDay: true,
      startTime: "",
      endTime: "",
    });
  });

  it("proposes 09:00 to 10:00 when it becomes timed again", () => {
    const allDay = withAllDay(draft({}), true);

    expect(withAllDay(allDay, false)).toMatchObject({
      allDay: false,
      startTime: "09:00",
      endDate: "2026-11-16",
      endTime: "10:00",
    });
    expect(withAllDay(draft({}), false)).toEqual(draft({}));
  });
});

describe("the summaries of the panel cards", () => {
  it("says when the event happens", () => {
    expect(whenSummary(draft({}))).toBe("Mon 16 Nov · 10:00–11:00");
    expect(
      whenSummary(draft({ endDate: "2026-11-17", endTime: "02:00" })),
    ).toBe("Mon 16 Nov 10:00 – Tue 17 Nov 02:00");
    expect(whenSummary(draft({ allDay: true }))).toBe("Mon 16 Nov · All day");
    expect(whenSummary(draft({ allDay: true, endDate: "2026-11-18" }))).toBe(
      "Mon 16 Nov – Wed 18 Nov",
    );
    expect(whenSummary(draft({ startDate: "" }))).toBe("");
  });

  it("says how the event repeats", () => {
    expect(repeatSummary(draft({}))).toBe("Does not repeat");
    expect(repeatSummary(draft({ repeat: "weekly" }))).toBe("Every week");
    expect(repeatSummary(draft({ repeat: "yearly" }))).toBe("Every year");
    expect(
      repeatSummary(
        draft({ repeat: "weekly", interval: "2", until: "2027-06-30" }),
      ),
    ).toBe("Every 2 weeks until 30 Jun 2027");
    expect(repeatSummary(draft({ repeat: "daily", interval: "3" }))).toBe(
      "Every 3 days",
    );
    expect(repeatSummary(draft({ repeat: "monthly", interval: "" }))).toBe(
      "Every month",
    );
  });

  it("knows whether a draft was changed", () => {
    expect(sameDraft(draft({}), draft({}))).toBe(true);
    expect(sameDraft(draft({}), draft({ notes: "x" }))).toBe(false);
  });
});
