import type { Occurrence } from "@lifeos/contracts";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { automaticOccurrence } from "../../../test/fake-calendar-api";
import { findDayList, renderToday } from "../../../test/render-today";
import { dayAgenda } from "./day-agenda";

const TODAY = "2026-12-25";

function event(
  title: string,
  startTime: string | null,
  overrides: Partial<Occurrence> = {},
): Occurrence {
  return {
    key: title,
    kind: "event",
    calendarId: 1,
    source: null,
    eventId: 1,
    title,
    allDay: startTime === null,
    startDate: TODAY,
    startTime,
    endDate: TODAY,
    endTime: startTime === null ? null : "23:00",
    recurring: false,
    run: null,
    plan: null,
    ...overrides,
  };
}

const CHRISTMAS = automaticOccurrence(
  "belgianHolidays",
  "Christmas Day",
  TODAY,
);

describe("dayAgenda", () => {
  it("lists the holiday, then all-day events, then timed events with their time", () => {
    expect(
      dayAgenda(
        [
          event("Dinner at Mum's", "19:00"),
          event("Brunch", "11:30"),
          event("Tom's birthday", null),
          CHRISTMAS,
        ],
        TODAY,
      ),
    ).toBe(
      "Christmas Day · Tom's birthday · 11:30 Brunch · 19:00 Dinner at Mum's",
    );
  });

  it("is nothing without an event or a holiday", () => {
    expect(dayAgenda([], TODAY)).toBeNull();
    expect(dayAgenda(undefined, TODAY)).toBeNull();
    expect(dayAgenda([CHRISTMAS], undefined)).toBeNull();
  });

  it("leaves out runs and outings, which have their own cards", () => {
    expect(
      dayAgenda(
        [
          automaticOccurrence("runs", "Run", TODAY),
          automaticOccurrence("outings", "Dinner with Anne", TODAY),
        ],
        TODAY,
      ),
    ).toBeNull();
  });

  it("names an event that began on an earlier day without a time", () => {
    expect(
      dayAgenda(
        [
          event("Night shift", "22:00", {
            startDate: "2026-12-24",
            endTime: "06:00",
          }),
          event("Trip", null, {
            startDate: "2026-12-23",
            endDate: "2026-12-27",
          }),
        ],
        TODAY,
      ),
    ).toBe("Trip · Night shift");
  });

  it("ignores what does not touch the day", () => {
    expect(
      dayAgenda(
        [
          event("Yesterday", "10:00", {
            startDate: "2026-12-24",
            endDate: "2026-12-24",
          }),
          event("Until midnight", "20:00", {
            startDate: "2026-12-24",
            endTime: "00:00",
          }),
        ],
        TODAY,
      ),
    ).toBeNull();
  });
});

describe("the events line of Today", () => {
  let api: FakeApi;

  beforeEach(() => {
    api = new FakeApi(TODAY);
    api.install();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lists today's holiday and events under the Day label", async () => {
    api.calendar.automaticOccurrences = [CHRISTMAS];
    api.calendar.addEvent({
      calendarId: 1,
      title: "Dinner at Mum's",
      allDay: false,
      startDate: TODAY,
      startTime: "19:00",
      endDate: TODAY,
      endTime: "22:00",
    });
    renderToday();
    const day = await findDayList();

    expect(
      await within(day).findByText("Christmas Day · 19:00 Dinner at Mum's"),
    ).toBeInTheDocument();
    expect(api.requestsTo("GET", "/api/calendar/occurrences")[0]?.query).toBe(
      `from=${TODAY}&to=${TODAY}`,
    );
  });

  it("shows no line on a day without an event or a holiday", async () => {
    renderToday();
    const day = await findDayList();
    await waitFor(() => {
      expect(api.requestsTo("GET", "/api/calendar/occurrences")).toHaveLength(
        1,
      );
    });

    expect(day.querySelector("p[title]")).toBeNull();
    expect(within(day).getAllByRole("listitem").length).toBeGreaterThan(0);
  });

  it("follows the selected day", async () => {
    api.calendar.automaticOccurrences = [CHRISTMAS];
    renderToday();
    const day = await findDayList();
    await within(day).findByText("Christmas Day");

    fireEvent.click(screen.getByRole("button", { name: "Previous day" }));

    await waitFor(() => {
      expect(within(day).queryByText("Christmas Day")).not.toBeInTheDocument();
    });
  });
});
