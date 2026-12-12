import { renderHook, waitFor } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeApi } from "../../../test/fake-api";
import { automaticOccurrence } from "../../../test/fake-calendar-api";
import { planOccurrence, planPeriod } from "../../../test/plan-fixtures";
import { brusselsMoment } from "../calendar/brussels-time";
import {
  createDataClient,
  DataProvider,
  type DataClient,
} from "../DataProvider";
import { ApiError } from "../http/api-error";
import {
  useCalendarActions,
  useCalendarEvent,
  useCalendars,
  useOccurrences,
} from "./calendar-queries";
import { useSaveDay } from "./day-queries";

const TODAY = "2026-11-14";
const WEEK = { from: "2026-11-09", to: "2026-11-15" };

const MEETING = {
  calendarId: 2,
  title: "Team meeting",
  allDay: false,
  startDate: "2026-11-09",
  startTime: "10:00",
  endDate: "2026-11-09",
  endTime: "11:00",
} as const;

let api: FakeApi;
let client: DataClient;

function wrapper({ children }: { children: ReactNode }): ReactElement {
  return <DataProvider client={client}>{children}</DataProvider>;
}

beforeEach(() => {
  api = new FakeApi(TODAY);
  api.install();
  client = createDataClient();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function useCalendarData() {
  return {
    calendars: useCalendars(),
    occurrences: useOccurrences(WEEK),
    actions: useCalendarActions(),
  };
}

async function renderCalendarData() {
  const rendered = renderHook(useCalendarData, { wrapper });
  await waitFor(() => {
    expect(rendered.result.current.calendars.data).toBeDefined();
    expect(rendered.result.current.occurrences.data).toBeDefined();
  });
  return rendered;
}

function titles(rendered: Awaited<ReturnType<typeof renderCalendarData>>) {
  return rendered.result.current.occurrences.data?.occurrences.map(
    (occurrence) => occurrence.title,
  );
}

describe("the calendar queries", () => {
  it("load the calendars, the default one first, and the automatic sources", async () => {
    const { result } = await renderCalendarData();

    expect(
      result.current.calendars.data?.calendars.map((calendar) => calendar.name),
    ).toEqual(["My calendar", "Professional"]);
    expect(
      result.current.calendars.data?.calendars.map(
        (calendar) => calendar.isDefault,
      ),
    ).toEqual([true, false]);
    expect(
      result.current.calendars.data?.sources.map((source) => source.name),
    ).toEqual(["Belgian holidays", "Runs", "Outings", "Workouts"]);
  });

  it("load the routines of a range whatever the calendars show, with the periods of the routines done on any day", async () => {
    api.calendar.calendars = api.calendar.calendars.map((calendar) => ({
      ...calendar,
      visible: false,
    }));
    api.calendar.routines = [
      planOccurrence({ dueOn: "2026-11-11" }),
      planOccurrence({ planId: 2, title: "Clean", dueOn: "2026-11-30" }),
    ];
    api.calendar.periods = [
      planPeriod({ from: "2026-11-09", to: "2026-11-15" }),
      planPeriod({ planId: 8, title: "Reading", from: "2026-11-16" }),
    ];
    const rendered = await renderCalendarData();
    const answer = rendered.result.current.occurrences.data;

    expect(
      answer?.occurrences.map((occurrence) => [
        occurrence.kind,
        occurrence.source,
        occurrence.title,
        occurrence.startDate,
        occurrence.plan?.planId,
      ]),
    ).toEqual([["plan", null, "Vacuum", "2026-11-11", 1]]);
    expect(
      answer?.periods.map((period) => [period.title, period.from, period.to]),
    ).toEqual([["Stretching", "2026-11-09", "2026-11-15"]]);
  });

  it("load the occurrences of a range, and nothing without a range", async () => {
    api.calendar.addEvent(MEETING);
    const rendered = await renderCalendarData();
    const idle = renderHook(() => useOccurrences(undefined), { wrapper });

    expect(titles(rendered)).toEqual(["Team meeting"]);
    expect(api.requestsTo("GET", "/api/calendar/occurrences")[0]?.query).toBe(
      "from=2026-11-09&to=2026-11-15",
    );
    expect(idle.result.current.fetchStatus).toBe("idle");
  });

  it("load one event for editing", async () => {
    const stored = api.calendar.addEvent(MEETING);
    const { result } = renderHook(() => useCalendarEvent(stored.id), {
      wrapper,
    });

    await waitFor(() => {
      expect(result.current.data).toEqual(stored);
    });
  });
});

describe("the calendar actions", () => {
  it("add an event and reload the occurrences and the event counts", async () => {
    const rendered = await renderCalendarData();

    const saved = await rendered.result.current.actions.saveEvent(
      null,
      MEETING,
    );

    expect(saved.id).toBe(1);
    await waitFor(() => {
      expect(titles(rendered)).toEqual(["Team meeting"]);
      expect(
        rendered.result.current.calendars.data?.calendars[1]?.eventCount,
      ).toBe(1);
    });
  });

  it("replace and remove an event", async () => {
    const stored = api.calendar.addEvent(MEETING);
    const rendered = await renderCalendarData();

    await rendered.result.current.actions.saveEvent(stored.id, {
      ...MEETING,
      title: "Stand-up",
    });
    await waitFor(() => {
      expect(titles(rendered)).toEqual(["Stand-up"]);
    });

    await rendered.result.current.actions.removeEvent(stored.id);
    await waitFor(() => {
      expect(titles(rendered)).toEqual([]);
    });
    expect(api.requestsTo("DELETE", "/api/calendar/events/1")).toHaveLength(1);
  });

  it("add, rename and remove a calendar", async () => {
    const rendered = await renderCalendarData();
    const { actions } = rendered.result.current;
    const names = () =>
      rendered.result.current.calendars.data?.calendars.map(
        (calendar) => calendar.name,
      );

    const family = await actions.saveCalendar(null, {
      name: "Family",
      color: "heart",
    });
    await waitFor(() => {
      expect(names()).toEqual(["My calendar", "Professional", "Family"]);
    });

    await actions.saveCalendar(family.id, { name: "Home", color: "body" });
    await waitFor(() => {
      expect(names()).toEqual(["My calendar", "Professional", "Home"]);
    });

    await actions.removeCalendar(family.id);
    await waitFor(() => {
      expect(names()).toEqual(["My calendar", "Professional"]);
    });
  });

  it("hide a calendar at once, then leave out its events", async () => {
    api.calendar.addEvent(MEETING);
    const rendered = await renderCalendarData();
    const work = rendered.result.current.calendars.data?.calendars[1];
    if (work === undefined) {
      throw new Error("The professional calendar is listed");
    }
    api.holdAnswers();

    const hiding = rendered.result.current.actions.setCalendarVisible(
      work,
      false,
    );

    await waitFor(() => {
      expect(
        rendered.result.current.calendars.data?.calendars[1]?.visible,
      ).toBe(false);
    });
    api.releaseAnswers();
    await hiding;
    await waitFor(() => {
      expect(titles(rendered)).toEqual([]);
    });
    expect(api.lastSavedBody()).toEqual({
      name: "Professional",
      color: "drinks",
      visible: false,
      sources: {
        belgianHolidays: true,
        runs: true,
        outings: true,
        workouts: true,
      },
    });
  });

  it("keep the source switches of a calendar when hiding it", async () => {
    const withoutRuns = {
      belgianHolidays: true,
      runs: false,
      outings: true,
      workouts: true,
    };
    api.calendar.calendars = api.calendar.calendars.map((calendar) =>
      calendar.isDefault ? calendar : { ...calendar, sources: withoutRuns },
    );
    const rendered = await renderCalendarData();
    const professional = rendered.result.current.calendars.data?.calendars[1];
    if (professional === undefined) {
      throw new Error("The second calendar is missing");
    }

    await rendered.result.current.actions.setCalendarVisible(
      professional,
      false,
    );

    expect(api.calendar.calendars[1]).toMatchObject({
      visible: false,
      sources: withoutRuns,
    });
  });

  it("leave out a source once no visible calendar includes it, and reload", async () => {
    api.calendar.automaticOccurrences = [
      automaticOccurrence("belgianHolidays", "Armistice Day", "2026-11-11"),
    ];
    const rendered = await renderCalendarData();
    expect(titles(rendered)).toEqual(["Armistice Day"]);
    const withoutHolidays = {
      belgianHolidays: false,
      runs: true,
      outings: true,
      workouts: true,
    };

    for (const calendar of rendered.result.current.calendars.data?.calendars ??
      []) {
      await rendered.result.current.actions.saveCalendar(calendar.id, {
        name: calendar.name,
        color: calendar.color,
        visible: calendar.visible,
        sources: withoutHolidays,
      });
    }

    await waitFor(() => {
      expect(titles(rendered)).toEqual([]);
    });
  });

  it("pass on the refusal to delete the default calendar", async () => {
    const rendered = await renderCalendarData();

    await expect(
      rendered.result.current.actions.removeCalendar(1),
    ).rejects.toMatchObject({ status: 409, code: "conflict" });
    expect(api.calendar.calendars).toHaveLength(2);
  });

  it("pass on what the API refuses", async () => {
    const rendered = await renderCalendarData();
    api.calendar.refuseNextSave([
      { path: "title", message: "must be between 1 and 120 characters" },
    ]);

    await expect(
      rendered.result.current.actions.saveEvent(null, MEETING),
    ).rejects.toBeInstanceOf(ApiError);
  });
});

describe("occurrences derived from other data", () => {
  it("reload after a day is saved, since outings come from it", async () => {
    const rendered = renderHook(
      () => ({ occurrences: useOccurrences(WEEK), saveDay: useSaveDay() }),
      { wrapper },
    );
    await waitFor(() => {
      expect(rendered.result.current.occurrences.data).toBeDefined();
    });
    const before = api.requestsTo("GET", "/api/calendar/occurrences").length;

    await rendered.result.current.saveDay(TODAY, { mood: 4 });

    await waitFor(() => {
      expect(
        api.requestsTo("GET", "/api/calendar/occurrences").length,
      ).toBeGreaterThan(before);
    });
  });
});

describe("brusselsMoment", () => {
  it("gives the Brussels date and minute of an instant, in winter and in summer", () => {
    expect(brusselsMoment(new Date("2026-11-14T10:42:30Z"))).toEqual({
      date: "2026-11-14",
      minute: 11 * 60 + 42,
    });
    expect(brusselsMoment(new Date("2026-07-01T10:00:00Z"))).toEqual({
      date: "2026-07-01",
      minute: 12 * 60,
    });
  });

  it("is already tomorrow in Brussels late in the UTC evening", () => {
    expect(brusselsMoment(new Date("2026-11-14T23:30:00Z"))).toEqual({
      date: "2026-11-15",
      minute: 30,
    });
  });
});
