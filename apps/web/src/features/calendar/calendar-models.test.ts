import type {
  CalendarDateText,
  CalendarsResponse,
  Occurrence,
  PlanCategory,
  PlanPeriod,
} from "@lifeos/contracts";
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  automaticOccurrence,
  automaticSources,
  defaultCalendars,
  routineOccurrence,
} from "../../../test/fake-calendar-api";
import { addDays } from "../../data";
import {
  PLANS_TODAY,
  WEEK_END,
  WEEK_START,
  planOccurrence,
  planPeriod,
  timeOfTheWeek,
} from "../plans/plan-samples";
import {
  ALL_DAY,
  ENTRY_GROUPS,
  HOLIDAY_NOTE,
  dayDetail,
  dayToOpenFor,
  groupOf,
  itemsOfDay,
  monthModel,
  namedMonth,
  periodTone,
  periodsOver,
  weekModel,
  weightOfDay,
  type CalendarFacts,
  type DayOpening,
} from "./calendar-day-model";
import { ROUTINES, directoryOf } from "./calendar-directory";
import {
  CALENDAR_VIEWS,
  DEFAULT_VIEW,
  FORMER_WEEK_VIEWS,
  VIEW_OPTIONS,
  rangeLabel,
  resolveDate,
  resolveOpenDay,
  resolveView,
  shiftedDate,
  viewRange,
  weeksOf,
} from "./calendar-view";
import { coversDay, lastDayOf, minuteOf } from "./event-times";
import {
  ROUTINES_FILTER_KEY,
  ROUTINES_HIDDEN,
  storeRoutinesShown,
  storedRoutinesShown,
  useRoutinesFilter,
} from "./routines-filter";

const CALENDARS: CalendarsResponse = {
  calendars: defaultCalendars(),
  sources: automaticSources(),
};
const directory = directoryOf(CALENDARS);

const DAY: CalendarDateText = "2026-11-13";
const NOVEMBER = viewRange("month", PLANS_TODAY).days;
const WEEK = viewRange("week", PLANS_TODAY).days;

function timed(
  title: string,
  startDate: CalendarDateText,
  startTime: string,
  endTime: string | null,
  overrides: Partial<Occurrence> = {},
): Occurrence {
  return {
    key: `${title}@${startDate}`,
    kind: "event",
    calendarId: 2,
    source: null,
    eventId: 1,
    title,
    allDay: false,
    startDate,
    startTime,
    endDate: startDate,
    endTime,
    recurring: false,
    run: null,
    plan: null,
    ...overrides,
  };
}

function allDay(
  title: string,
  startDate: CalendarDateText,
  endDate: CalendarDateText = startDate,
): Occurrence {
  return timed(title, startDate, "00:00", null, {
    allDay: true,
    startTime: null,
    endDate,
    calendarId: 1,
  });
}

function routine(
  title: string,
  dueOn: CalendarDateText,
  overrides: Parameters<typeof planOccurrence>[0] = {},
): Occurrence {
  return routineOccurrence(planOccurrence({ title, dueOn, ...overrides }), {
    key: `plan-${title}@${dueOn}`,
  });
}

function facts(overrides: Partial<CalendarFacts> = {}): CalendarFacts {
  return {
    occurrences: [],
    periods: [],
    weights: [],
    directory,
    today: PLANS_TODAY,
    routinesShown: true,
    ...overrides,
  };
}

function opening(overrides: Partial<DayOpening> = {}): DayOpening {
  return { selectedDay: null, onOpenDay: vi.fn(), ...overrides };
}

function titles(items: readonly { readonly title: string }[]): string[] {
  return items.map((item) => item.title);
}

const RUN = automaticOccurrence("runs", "Run", DAY, {
  allDay: false,
  startTime: "18:30",
  endTime: "19:14",
  run: { distanceM: 8200, durationSeconds: 2640, paceSecondsPerKm: 322 },
});

const MONTH_OF_SHEETS = planPeriod({
  planId: 2,
  category: "home",
  title: "Change the sheets",
  from: "2026-11-01",
  to: "2026-11-30",
  target: 1,
  amount: 0,
  percent: 0,
});

afterEach(() => {
  window.localStorage.removeItem(ROUTINES_FILTER_KEY);
  vi.restoreAllMocks();
});

describe("calendar views", () => {
  it("shows Monday to Sunday, or whole weeks around a month", () => {
    expect(viewRange("week", "2026-11-14")).toMatchObject({
      from: "2026-11-09",
      to: "2026-11-15",
    });
    expect(viewRange("week", "2026-11-14").days).toHaveLength(7);
    expect(viewRange("month", "2026-11-14")).toMatchObject({
      from: "2026-10-26",
      to: "2026-12-06",
    });
    expect(viewRange("month", "2026-11-14").days).toHaveLength(42);
    expect(viewRange("month", "2027-02-10").days).toHaveLength(28);
  });

  it("moves by a week or a month", () => {
    expect(shiftedDate("week", "2026-11-14", -1)).toBe("2026-11-07");
    expect(shiftedDate("week", "2026-11-14", 1)).toBe("2026-11-21");
    expect(shiftedDate("month", "2026-11-14", 1)).toBe("2026-12-14");
    expect(shiftedDate("month", "2026-01-31", 1)).toBe("2026-02-28");
  });

  it("labels the period shown", () => {
    expect(rangeLabel("week", "2026-11-14")).toBe("9 – 15 Nov 2026");
    expect(rangeLabel("week", "2026-12-01")).toBe("30 Nov – 6 Dec 2026");
    expect(rangeLabel("month", "2026-11-14")).toBe("November 2026");
  });

  it("offers the month and the week, the month first", () => {
    expect(CALENDAR_VIEWS).toEqual(["month", "week"]);
    expect(VIEW_OPTIONS).toEqual([
      { value: "month", label: "Month" },
      { value: "week", label: "Week" },
    ]);
  });

  it("opens on the month, whatever the screen, and on the month for a view it does not know", () => {
    expect(DEFAULT_VIEW).toBe("month");
    expect(resolveView(null)).toBe("month");
    expect(resolveView("month")).toBe("month");
    expect(resolveView("week")).toBe("week");
    expect(resolveView("fortnight")).toBe("month");
    expect(resolveView("")).toBe("month");
  });

  it("shows the week for the former day and work week views", () => {
    expect(FORMER_WEEK_VIEWS).toEqual(["day", "workWeek"]);
    expect(resolveView("day")).toBe("week");
    expect(resolveView("workWeek")).toBe("week");
  });

  it("falls back to today for a date that is missing or does not exist", () => {
    expect(resolveDate("2026-12-01", "2026-11-14")).toBe("2026-12-01");
    expect(resolveDate(null, "2026-11-14")).toBe("2026-11-14");
    expect(resolveDate("2026-02-30", "2026-11-14")).toBe("2026-11-14");
    expect(resolveDate("tomorrow", "2026-11-14")).toBe("2026-11-14");
  });

  it("opens a day only for a date that exists", () => {
    expect(resolveOpenDay("2026-11-18")).toBe("2026-11-18");
    expect(resolveOpenDay(null)).toBeNull();
    expect(resolveOpenDay("2026-02-30")).toBeNull();
    expect(resolveOpenDay("today")).toBeNull();
    expect(resolveOpenDay("")).toBeNull();
  });

  it("cuts days into weeks", () => {
    const weeks = weeksOf(viewRange("month", "2026-11-14").days);

    expect(weeks).toHaveLength(6);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weeks[0]?.[0]).toBe("2026-10-26");
    expect(weeks.at(-1)?.at(-1)).toBe("2026-12-06");
  });
});

describe("the days of an occurrence", () => {
  it("counts the minutes of a time of day", () => {
    expect(minuteOf("00:00")).toBe(0);
    expect(minuteOf("10:30")).toBe(630);
    expect(minuteOf("23:59")).toBe(1439);
  });

  it("covers each day from its first to its last", () => {
    const trip = allDay("Trip", "2026-11-13", "2026-11-15");

    expect(lastDayOf(trip)).toBe("2026-11-15");
    expect(
      [
        "2026-11-12",
        "2026-11-13",
        "2026-11-14",
        "2026-11-15",
        "2026-11-16",
      ].map((day) => coversDay(trip, day)),
    ).toEqual([false, true, true, true, false]);
  });

  it("covers the next day for an evening that goes past midnight", () => {
    const evening = timed("Evening", "2026-11-13", "19:30", "01:00", {
      endDate: "2026-11-14",
    });

    expect(lastDayOf(evening)).toBe("2026-11-14");
    expect(coversDay(evening, "2026-11-14")).toBe(true);
  });

  it("leaves an event that ends at midnight out of the next day", () => {
    const evening = timed("Evening", "2026-11-13", "19:30", "00:00", {
      endDate: "2026-11-14",
    });

    expect(lastDayOf(evening)).toBe("2026-11-13");
    expect(coversDay(evening, "2026-11-13")).toBe(true);
    expect(coversDay(evening, "2026-11-14")).toBe(false);
  });

  it("keeps the last day of an all-day event, which has no midnight", () => {
    expect(
      lastDayOf({
        ...allDay("Trip", "2026-11-13", "2026-11-14"),
        endTime: "00:00",
      }),
    ).toBe("2026-11-14");
  });
});

describe("the calendar of an occurrence", () => {
  it("is the calendar of an event, with its colour", () => {
    expect(directory(timed("Meeting", DAY, "10:00", "11:00"))).toEqual({
      name: "Professional",
      tone: "drinks",
    });
    expect(directory(allDay("Trip", DAY))).toEqual({
      name: "My calendar",
      tone: "sleep",
    });
  });

  it("is the automatic source of a holiday, a run, an outing and a workout", () => {
    expect(
      (["belgianHolidays", "runs", "outings", "workouts"] as const).map(
        (source) => directory(automaticOccurrence(source, "Item", DAY)),
      ),
    ).toEqual([
      { name: "Belgian holidays", tone: "neutral" },
      { name: "Runs", tone: "activity" },
      { name: "Outings", tone: "social" },
      { name: "Workouts", tone: "gym" },
    ]);
  });

  it.each<[PlanCategory, string]>([
    ["home", "home"],
    ["gym", "gym"],
    ["running", "activity"],
    ["reading", "learning"],
    ["series", "learning"],
    ["other", "neutral"],
  ])(
    "is Routines for a %s routine, with the tone of its category",
    (category, tone) => {
      const occurrence = routine("Routine", DAY, { category });

      expect(ROUTINES).toBe("Routines");
      expect(occurrence.source).toBeNull();
      expect(directory(occurrence)).toEqual({ name: "Routines", tone });
      expect(directoryOf(undefined)(occurrence)).toEqual({
        name: "Routines",
        tone,
      });
    },
  );

  it("knows no source for the routines", () => {
    expect(CALENDARS.sources.map((source) => source.name)).not.toContain(
      "Routines",
    );
    expect(CALENDARS.sources.map((source) => source.name)).not.toContain(
      "Plans",
    );
  });

  it("falls back to a neutral calendar while the calendars are not loaded, or for a calendar it does not know", () => {
    expect(directoryOf(undefined)(RUN)).toEqual({
      name: "Calendar",
      tone: "neutral",
    });
    expect(
      directory(timed("Meeting", DAY, "10:00", "11:00", { calendarId: 99 })),
    ).toEqual({ name: "Calendar", tone: "neutral" });
  });
});

describe("the Routines filter", () => {
  it("shows the routines until they are hidden", () => {
    expect(ROUTINES_FILTER_KEY).toBe("lifeos.calendar.routines");
    expect(ROUTINES_HIDDEN).toBe("hidden");
    expect(storedRoutinesShown()).toBe(true);
  });

  it("keeps the choice to hide them, and forgets it when they are shown again", () => {
    storeRoutinesShown(false);

    expect(window.localStorage.getItem("lifeos.calendar.routines")).toBe(
      "hidden",
    );
    expect(storedRoutinesShown()).toBe(false);

    storeRoutinesShown(true);

    expect(window.localStorage.getItem("lifeos.calendar.routines")).toBeNull();
    expect(storedRoutinesShown()).toBe(true);
  });

  it("shows the routines for any other stored value", () => {
    window.localStorage.setItem(ROUTINES_FILTER_KEY, "shown");

    expect(storedRoutinesShown()).toBe(true);
  });

  it("starts from the stored choice and stores each change", () => {
    storeRoutinesShown(false);
    const { result } = renderHook(() => useRoutinesFilter());

    expect(result.current[0]).toBe(false);

    act(() => {
      result.current[1](true);
    });

    expect(result.current[0]).toBe(true);
    expect(window.localStorage.getItem(ROUTINES_FILTER_KEY)).toBeNull();

    act(() => {
      result.current[1](false);
    });

    expect(result.current[0]).toBe(false);
    expect(window.localStorage.getItem(ROUTINES_FILTER_KEY)).toBe("hidden");
    expect(renderHook(() => useRoutinesFilter()).result.current[0]).toBe(false);
  });
});

describe("the items of a day", () => {
  it("knows four groups: routines, events, outings, workouts and runs", () => {
    expect(ENTRY_GROUPS).toEqual(["routine", "event", "outing", "activity"]);
    expect(groupOf(routine("Vacuum", DAY))).toBe("routine");
    expect(groupOf(timed("Meeting", DAY, "10:00", "11:00"))).toBe("event");
    expect(
      groupOf(automaticOccurrence("belgianHolidays", "Armistice Day", DAY)),
    ).toBe("event");
    expect(groupOf(automaticOccurrence("outings", "Dinner", DAY))).toBe(
      "outing",
    );
    expect(groupOf(automaticOccurrence("workouts", "Legs", DAY))).toBe(
      "activity",
    );
    expect(groupOf(RUN)).toBe("activity");
  });

  it("lists the routines first, then the events with the holidays, the outings, the workouts and runs", () => {
    const items = itemsOfDay(
      facts({
        occurrences: [
          automaticOccurrence("runs", "Morning run", DAY, {
            allDay: false,
            startTime: "07:00",
            endTime: "07:40",
          }),
          automaticOccurrence("workouts", "Legs and core", DAY, {
            allDay: false,
            startTime: "06:00",
            endTime: "06:40",
          }),
          automaticOccurrence("outings", "Lunch with Anne", DAY, {
            allDay: false,
            startTime: "05:00",
            endTime: "06:00",
          }),
          timed("Breakfast call", DAY, "04:00", "04:30"),
          automaticOccurrence("belgianHolidays", "Armistice Day", DAY),
          routine("Vacuum", DAY),
        ],
      }),
      DAY,
    );

    expect(items.map((item) => [item.group, item.title])).toEqual([
      ["routine", "Vacuum"],
      ["event", "Breakfast call"],
      ["event", "Armistice Day"],
      ["outing", "Lunch with Anne"],
      ["activity", "Legs and core"],
      ["activity", "Morning run"],
    ]);
  });

  it("puts the items with a time first inside a group, by time, then the others by title", () => {
    const items = itemsOfDay(
      facts({
        occurrences: [
          allDay("Mango", DAY),
          timed("Zebra", DAY, "08:00", "09:00"),
          allDay("Apple", DAY),
          timed("Alpha", DAY, "10:00", null),
          timed("Bravo", DAY, "10:00", "11:00"),
          routine("Water the plants", DAY),
          routine("Home routine", DAY, {
            startTime: "18:30",
            endTime: "19:30",
          }),
          routine("Clean", DAY),
        ],
      }),
      DAY,
    );

    expect(items.map((item) => [item.time, item.title])).toEqual([
      ["18:30", "Home routine"],
      ["", "Clean"],
      ["", "Water the plants"],
      ["08:00", "Zebra"],
      ["10:00", "Alpha"],
      ["10:00", "Bravo"],
      ["", "Apple"],
      ["", "Mango"],
    ]);
  });

  it("lists only what covers the day", () => {
    const shown = facts({
      occurrences: [
        timed("Yesterday", "2026-11-12", "10:00", "11:00"),
        timed("Today", DAY, "10:00", "11:00"),
        timed("Tomorrow", "2026-11-14", "10:00", "11:00"),
      ],
    });

    expect(titles(itemsOfDay(shown, DAY))).toEqual(["Today"]);
    expect(itemsOfDay(shown, "2026-11-20")).toEqual([]);
  });

  it("lists an event of several days on each of its days", () => {
    const shown = facts({
      occurrences: [allDay("Road trip", "2026-11-13", "2026-11-15")],
    });

    expect(
      [
        "2026-11-12",
        "2026-11-13",
        "2026-11-14",
        "2026-11-15",
        "2026-11-16",
      ].map((day) => titles(itemsOfDay(shown, day))),
    ).toEqual([[], ["Road trip"], ["Road trip"], ["Road trip"], []]);
    expect(itemsOfDay(shown, "2026-11-13")[0]?.key).not.toBe(
      itemsOfDay(shown, "2026-11-14")[0]?.key,
    );
    expect(itemsOfDay(shown, "2026-11-14")[0]?.detail).toBe(
      "Fri 13 Nov – Sun 15 Nov · My calendar",
    );
  });

  it("writes the time of an evening that goes past midnight on its first day only", () => {
    const shown = facts({
      occurrences: [
        timed("Evening", "2026-11-13", "19:30", "01:00", {
          endDate: "2026-11-14",
        }),
      ],
    });
    const [first] = itemsOfDay(shown, "2026-11-13");
    const [second] = itemsOfDay(shown, "2026-11-14");

    expect(first?.time).toBe("19:30");
    expect(first?.label).toBe("Evening, 19:30, Professional");
    expect(second?.time).toBe("");
    expect(second?.label).toBe("Evening, Professional");
    expect(second?.detail).toBe("Since Fri 13 Nov · Professional");
  });

  it("leaves the routines out when they are filtered out, and keeps everything else", () => {
    const occurrences = [
      routine("Vacuum", DAY),
      routine("Home routine", DAY, { startTime: "18:30", endTime: "19:30" }),
      timed("Meeting", DAY, "10:00", "11:00"),
      automaticOccurrence("workouts", "Home routine", DAY),
      RUN,
    ];

    expect(titles(itemsOfDay(facts({ occurrences }), DAY))).toEqual([
      "Home routine",
      "Vacuum",
      "Meeting",
      "Run",
      "Home routine",
    ]);
    expect(
      titles(itemsOfDay(facts({ occurrences, routinesShown: false }), DAY)),
    ).toEqual(["Meeting", "Run", "Home routine"]);
  });

  it("writes every routine of a day by its name, each as its own item", () => {
    const items = itemsOfDay(
      facts({
        occurrences: [
          routine("Vacuum", DAY),
          routine("Clean", DAY, { state: "missed" }),
          routine("Long run", DAY, { category: "running" }),
          routine("Stretch", DAY, { category: "other", state: "declined" }),
        ],
      }),
      DAY,
    );

    expect(items.map((item) => [item.title, item.tone, item.state])).toEqual([
      ["Clean", "home", "missed"],
      ["Long run", "activity", "planned"],
      ["Stretch", "neutral", "declined"],
      ["Vacuum", "home", "planned"],
    ]);
    expect(titles(items).some((title) => title.includes("·"))).toBe(false);
  });

  it("names an item with its title, its time, its calendar and the state of a routine", () => {
    const items = itemsOfDay(
      facts({
        occurrences: [
          timed("Team meeting", DAY, "10:00", "11:00"),
          allDay("Road trip", DAY),
          automaticOccurrence("belgianHolidays", "Armistice Day", DAY),
          RUN,
          routine("Vacuum", DAY),
          routine("Home routine", DAY, {
            category: "gym",
            startTime: "18:30",
            endTime: "19:30",
            state: "done",
            doneOn: DAY,
          }),
          routine("Clean", "2026-11-10", {
            plannedOn: DAY,
            state: "postponed",
            postponedFrom: "2026-11-10",
          }),
        ],
      }),
      DAY,
    );

    expect(items.map((item) => item.label)).toEqual([
      "Home routine, 18:30, Routines, Done on Fri 13 Nov",
      "Clean, Routines, Postponed from Tue 10 Nov",
      "Vacuum, Routines, Planned",
      "Team meeting, 10:00, Professional",
      "Armistice Day, Belgian holidays",
      "Road trip, My calendar",
      "Run, 18:30, Runs",
    ]);
    expect(items.map((item) => item.tone)).toEqual([
      "gym",
      "home",
      "home",
      "drinks",
      "neutral",
      "sleep",
      "activity",
    ]);
    expect(items.map((item) => item.state)).toEqual([
      "done",
      "postponed",
      "planned",
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
    expect(items.every((item) => item.key.endsWith(`#${DAY}`))).toBe(true);
    expect(new Set(items.map((item) => item.key)).size).toBe(items.length);
  });

  it("details when an event happens and in which calendar", () => {
    const detailOf = (occurrence: Occurrence): string | undefined =>
      itemsOfDay(facts({ occurrences: [occurrence] }), DAY)[0]?.detail;

    expect(ALL_DAY).toBe("All day");
    expect(detailOf(timed("Meeting", DAY, "08:00", "10:00"))).toBe(
      "08:00–10:00 · Professional",
    );
    expect(detailOf(timed("Evening", DAY, "19:30", null))).toBe(
      "19:30 · Professional",
    );
    expect(detailOf(allDay("Trip", DAY))).toBe("All day · My calendar");
    expect(
      detailOf(
        automaticOccurrence("outings", "Dinner with Anne", DAY, {
          allDay: false,
          startTime: "19:30",
          endTime: "23:45",
        }),
      ),
    ).toBe("19:30–23:45 · Outings");
    expect(detailOf(automaticOccurrence("workouts", "Workout", DAY))).toBe(
      "All day · Workouts",
    );
  });

  it("details a run with its figures and a holiday as a public holiday", () => {
    const items = itemsOfDay(
      facts({
        occurrences: [
          RUN,
          automaticOccurrence("belgianHolidays", "Armistice Day", DAY),
          automaticOccurrence("runs", "Run without figures", DAY, {
            allDay: false,
            startTime: "07:00",
            endTime: null,
            run: {
              distanceM: null,
              durationSeconds: null,
              paceSecondsPerKm: null,
            },
          }),
        ],
      }),
      DAY,
    );

    expect(HOLIDAY_NOTE).toBe("Public holiday in Belgium");
    expect(items.map((item) => [item.title, item.detail])).toEqual([
      ["Armistice Day", "Public holiday in Belgium"],
      ["Run without figures", "07:00 · Runs"],
      ["Run", "18:30–19:14 · 8.2 km · 5:22 /km · 44 min · Runs"],
    ]);
  });

  it("details a routine with its time and its state", () => {
    const detailOf = (occurrence: Occurrence): string | undefined =>
      itemsOfDay(facts({ occurrences: [occurrence] }), DAY)[0]?.detail;

    expect(detailOf(routine("Vacuum", DAY))).toBe("Any time of the day");
    expect(
      detailOf(
        routine("Home routine", DAY, { startTime: "18:30", endTime: "19:30" }),
      ),
    ).toBe("18:30–19:30");
    expect(
      detailOf(routine("Vacuum", DAY, { state: "done", doneOn: DAY })),
    ).toBe("Any time of the day · Done on Fri 13 Nov");
    expect(detailOf(routine("Vacuum", DAY, { state: "declined" }))).toBe(
      "Any time of the day · Declined",
    );
    expect(
      detailOf(routine("Long run", DAY, { category: "running", targetKm: 8 })),
    ).toBe("8 km or more");
  });

  it("lists a time of a frequency on the day it was done, with its state", () => {
    const done = routineOccurrence(
      timeOfTheWeek({
        planId: 7,
        category: "other",
        title: "Stretching",
        state: "done",
        doneOn: "2026-11-17",
        shownOn: "2026-11-17",
        resolvedBy: "manual",
        actions: ["reset"],
      }),
    );
    const shown = facts({ occurrences: [done] });
    const [item] = itemsOfDay(shown, "2026-11-17");

    expect(done.plan?.onAnyDay).toBe(true);
    expect(item).toMatchObject({
      group: "routine",
      title: "Stretching",
      tone: "neutral",
      state: "done",
      label: "Stretching, Routines, Done on Tue 17 Nov",
      detail: "Any time of the day · Done on Tue 17 Nov",
    });
    expect(itemsOfDay(shown, WEEK_END)).toEqual([]);
    expect(itemsOfDay(shown, WEEK_START)).toEqual([]);
  });
});

describe("the weight of a day", () => {
  const weights = [
    { date: "2026-11-12", weightKg: 81.4, estimated: false },
    { date: DAY, weightKg: 81.2, estimated: true },
  ];

  it("is the weight logged that day", () => {
    expect(weightOfDay(weights, "2026-11-12")).toBe("81.4 kg");
  });

  it("ignores an estimated weight", () => {
    expect(weightOfDay(weights, DAY)).toBeNull();
  });

  it("is nothing on a day without a weight", () => {
    expect(weightOfDay(weights, "2026-11-14")).toBeNull();
    expect(weightOfDay([], DAY)).toBeNull();
  });
});

describe("the routines to do on any day", () => {
  const stretching = planPeriod();
  const reading = planPeriod({
    planId: 5,
    category: "reading",
    title: "Reading",
    unit: "pages",
    target: 100,
    amount: 40,
    percent: 40,
  });

  it("are the periods that touch the days asked for", () => {
    const shown = facts({ periods: [stretching, MONTH_OF_SHEETS] });

    expect(titles(periodsOver(shown, WEEK_START, WEEK_END))).toEqual([
      "Change the sheets",
      "Stretching",
    ]);
    expect(titles(periodsOver(shown, "2026-11-22", "2026-11-28"))).toEqual([
      "Change the sheets",
      "Stretching",
    ]);
    expect(titles(periodsOver(shown, "2026-11-23", "2026-11-29"))).toEqual([
      "Change the sheets",
    ]);
    expect(titles(periodsOver(shown, "2026-11-10", "2026-11-15"))).toEqual([
      "Change the sheets",
    ]);
    expect(periodsOver(shown, "2026-12-01", "2026-12-06")).toEqual([]);
    expect(periodsOver(shown, "2026-10-26", "2026-10-31")).toEqual([]);
  });

  it("are listed by name, then by routine, then by the end of their period", () => {
    const later = planPeriod({ from: "2026-11-23", to: "2026-11-29" });
    const namesake = planPeriod({ planId: 3 });
    const shown = facts({
      periods: [later, stretching, reading, namesake, MONTH_OF_SHEETS],
    });

    expect(
      periodsOver(shown, "2026-11-01", "2026-11-30").map((period) => [
        period.title,
        period.planId,
        period.to,
      ]),
    ).toEqual([
      ["Change the sheets", 2, "2026-11-30"],
      ["Reading", 5, "2026-11-22"],
      ["Stretching", 3, "2026-11-22"],
      ["Stretching", 7, "2026-11-22"],
      ["Stretching", 7, "2026-11-29"],
    ]);
  });

  it("are left out when the routines are filtered out", () => {
    expect(
      periodsOver(
        facts({ periods: [stretching, reading], routinesShown: false }),
        WEEK_START,
        WEEK_END,
      ),
    ).toEqual([]);
  });

  it("take the tone of the category of their routine", () => {
    expect(periodTone(stretching)).toBe("neutral");
    expect(periodTone(reading)).toBe("learning");
    expect(periodTone(MONTH_OF_SHEETS)).toBe("home");
  });

  it("open today while their period runs, their last day once it is over, their first day before it starts", () => {
    expect(dayToOpenFor(stretching, PLANS_TODAY)).toBe(PLANS_TODAY);
    expect(dayToOpenFor(stretching, WEEK_START)).toBe(WEEK_START);
    expect(dayToOpenFor(stretching, WEEK_END)).toBe(WEEK_END);
    expect(dayToOpenFor(stretching, "2026-11-25")).toBe(WEEK_END);
    expect(dayToOpenFor(stretching, "2026-11-10")).toBe(WEEK_START);
  });
});

describe("the month", () => {
  it("heads its columns from Monday to Sunday and lays out whole weeks", () => {
    const month = monthModel(PLANS_TODAY, NOVEMBER, facts(), opening());

    expect(month.weekdays).toEqual([
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
    ]);
    expect(month.weeks.map((week) => [week.key, week.label])).toEqual([
      ["2026-10-26", "week of Mon 26 Oct"],
      ["2026-11-02", "week of Mon 2 Nov"],
      ["2026-11-09", "week of Mon 9 Nov"],
      ["2026-11-16", "week of Mon 16 Nov"],
      ["2026-11-23", "week of Mon 23 Nov"],
      ["2026-11-30", "week of Mon 30 Nov"],
    ]);
    expect(month.weeks.every((week) => week.days.length === 7)).toBe(true);
  });

  it("numbers and names each day, marking today and the days of the other months", () => {
    const month = monthModel(PLANS_TODAY, NOVEMBER, facts(), opening());
    const days = month.weeks.flatMap((week) => week.days);
    const today = days.find((day) => day.key === PLANS_TODAY);

    expect(today).toMatchObject({
      dayNumber: "18",
      heading: "Wed 18",
      label: "Wed 18 Nov",
      today: true,
      outside: false,
      selected: false,
      holiday: false,
      weight: null,
      entries: [],
    });
    expect(days.filter((day) => day.today)).toHaveLength(1);
    expect(days.filter((day) => day.outside).map((day) => day.key)).toEqual([
      "2026-10-26",
      "2026-10-27",
      "2026-10-28",
      "2026-10-29",
      "2026-10-30",
      "2026-10-31",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
    ]);
  });

  it("gives each day its items, its weight and the mark of a Belgian holiday", () => {
    const month = monthModel(
      PLANS_TODAY,
      NOVEMBER,
      facts({
        occurrences: [
          automaticOccurrence("belgianHolidays", "Armistice Day", "2026-11-11"),
          timed("Team meeting", "2026-11-11", "10:00", "11:00"),
          allDay("Road trip", "2026-11-13", "2026-11-17"),
          routine("Vacuum", "2026-11-11"),
        ],
        weights: [
          { date: "2026-11-11", weightKg: 81.4, estimated: false },
          { date: "2026-11-12", weightKg: 81.3, estimated: true },
        ],
      }),
      opening(),
    );
    const dayOf = (key: string) =>
      month.weeks.flatMap((week) => week.days).find((day) => day.key === key);

    expect(dayOf("2026-11-11")).toMatchObject({
      holiday: true,
      weight: "81.4 kg",
    });
    expect(
      dayOf("2026-11-11")?.entries.map((entry) => [
        entry.time,
        entry.title,
        entry.tone,
        entry.state,
      ]),
    ).toEqual([
      ["", "Vacuum", "home", "planned"],
      ["10:00", "Team meeting", "drinks", undefined],
      ["", "Armistice Day", "neutral", undefined],
    ]);
    expect(dayOf("2026-11-12")).toMatchObject({ holiday: false, weight: null });
    expect(
      [
        "2026-11-12",
        "2026-11-13",
        "2026-11-15",
        "2026-11-16",
        "2026-11-17",
      ].map((key) => dayOf(key)?.entries.map((entry) => entry.title)),
    ).toEqual([[], ["Road trip"], ["Road trip"], ["Road trip"], ["Road trip"]]);
    expect(dayOf("2026-11-13")?.holiday).toBe(false);
  });

  it("writes every routine of a day by its name, also on a day that already has other routines", () => {
    const month = monthModel(
      PLANS_TODAY,
      NOVEMBER,
      facts({
        occurrences: [
          routine("Vacuum", "2026-11-11"),
          routine("Clean", "2026-11-11", { state: "missed" }),
          routine("Water the plants", "2026-11-11"),
          routine("Stretching", "2026-11-11", { category: "other" }),
          routine("Long run", "2026-11-12", { category: "running" }),
        ],
      }),
      opening(),
    );
    const entriesOf = (key: string) =>
      month.weeks
        .flatMap((week) => week.days)
        .find((day) => day.key === key)
        ?.entries.map((entry) => entry.title);

    expect(entriesOf("2026-11-11")).toEqual([
      "Clean",
      "Stretching",
      "Vacuum",
      "Water the plants",
    ]);
    expect(entriesOf("2026-11-12")).toEqual(["Long run"]);
  });

  it("opens a day from its cell, and marks the chosen day", () => {
    const onOpenDay = vi.fn();
    const month = monthModel(
      PLANS_TODAY,
      NOVEMBER,
      facts(),
      opening({ selectedDay: "2026-11-20", onOpenDay }),
    );
    const days = month.weeks.flatMap((week) => week.days);

    expect(days.filter((day) => day.selected).map((day) => day.key)).toEqual([
      "2026-11-20",
    ]);

    days.find((day) => day.key === "2026-11-05")?.onOpen();

    expect(onOpenDay).toHaveBeenCalledTimes(1);
    expect(onOpenDay).toHaveBeenCalledWith("2026-11-05");
  });

  it("lists a frequency routine on every week of its period", () => {
    const month = monthModel(
      PLANS_TODAY,
      NOVEMBER,
      facts({ periods: [MONTH_OF_SHEETS, planPeriod()] }),
      opening(),
    );

    expect(
      month.weeks.map((week) => [
        week.key,
        week.periods.map((period) => period.title),
      ]),
    ).toEqual([
      ["2026-10-26", ["Change the sheets"]],
      ["2026-11-02", ["Change the sheets"]],
      ["2026-11-09", ["Change the sheets"]],
      ["2026-11-16", ["Change the sheets", "Stretching"]],
      ["2026-11-23", ["Change the sheets"]],
      ["2026-11-30", ["Change the sheets"]],
    ]);
    expect(
      new Set(
        month.weeks.flatMap((week) => week.periods.map((period) => period.key)),
      ).size,
    ).toBe(7);
  });

  it("lists a frequency of several weeks on each of its weeks, and on no other", () => {
    const fortnight = planPeriod({
      planId: 9,
      title: "Clean",
      category: "home",
      from: "2026-11-09",
      to: "2026-11-22",
      target: 1,
      amount: 0,
      percent: 0,
    });
    const month = monthModel(
      PLANS_TODAY,
      NOVEMBER,
      facts({ periods: [fortnight] }),
      opening(),
    );

    expect(month.weeks.map((week) => week.periods.length)).toEqual([
      0, 0, 1, 1, 0, 0,
    ]);
  });

  it("sums up a period with its short progress, its standing and its tone, and names it in full", () => {
    const month = monthModel(
      PLANS_TODAY,
      NOVEMBER,
      facts({
        periods: [
          planPeriod(),
          planPeriod({
            planId: 5,
            category: "reading",
            title: "Reading",
            unit: "pages",
            target: 100,
            amount: 120,
            percent: 120,
            standing: "done",
            toActOn: null,
          }),
          MONTH_OF_SHEETS,
        ],
      }),
      opening(),
    );
    const week = month.weeks.find(({ key }) => key === WEEK_START);

    expect(
      week?.periods.map(({ title, tone, progress, standing, label }) => ({
        title,
        tone,
        progress,
        standing,
        label,
      })),
    ).toEqual([
      {
        title: "Change the sheets",
        tone: "home",
        progress: "0/1",
        standing: "open",
        label: "Change the sheets, 0 of 1 time, this month",
      },
      {
        title: "Reading",
        tone: "learning",
        progress: "120 %",
        standing: "done",
        label: "Reading, 120 of 100 pages · 120 %, this week",
      },
      {
        title: "Stretching",
        tone: "neutral",
        progress: "1/3",
        standing: "open",
        label: "Stretching, 1 of 3 times, this week",
      },
    ]);
  });

  it("names the month after the progress of a monthly routine in a week that straddles two months, one entry per month", () => {
    const weekOfTwoMonths = viewRange("week", "2026-11-30").days;
    const november = { ...MONTH_OF_SHEETS, amount: 1, percent: 100 };
    const december = planPeriod({
      ...MONTH_OF_SHEETS,
      from: "2026-12-01",
      to: "2026-12-31",
    });
    const shown = (
      periods: readonly PlanPeriod[],
      days: readonly CalendarDateText[],
    ) =>
      weekModel(days, facts({ periods }), opening()).periods.map(
        ({ title, progress, label }) => [title, progress, label],
      );

    expect(shown([november, december], weekOfTwoMonths)).toEqual([
      [
        "Change the sheets",
        "1/1 · Nov",
        "Change the sheets, 1 of 1 time · Nov, this month",
      ],
      [
        "Change the sheets",
        "0/1 · Dec",
        "Change the sheets, 0 of 1 time · Dec, until thu 31 dec",
      ],
    ]);
    expect(shown([MONTH_OF_SHEETS], WEEK)).toEqual([
      [
        "Change the sheets",
        "0/1",
        "Change the sheets, 0 of 1 time, this month",
      ],
    ]);
    expect(
      shown(
        [planPeriod({ from: "2026-11-30", to: "2026-12-06" })],
        weekOfTwoMonths,
      ).map(([, progress]) => progress),
    ).toEqual(["1/3"]);
    expect(
      monthModel(
        PLANS_TODAY,
        NOVEMBER,
        facts({ periods: [november, december] }),
        opening(),
      )
        .weeks.find(({ key }) => key === "2026-11-30")
        ?.periods.map(({ progress }) => progress),
    ).toEqual(["1/1 · Nov", "0/1 · Dec"]);
    expect(namedMonth(december, "2026-11-23", "2026-11-29")).toBeNull();
  });

  it("opens the day to act on from a period: today, or the nearest day of the period", () => {
    const onOpenDay = vi.fn();
    const month = monthModel(
      PLANS_TODAY,
      NOVEMBER,
      facts({
        periods: [
          planPeriod(),
          planPeriod({ planId: 8, from: "2026-11-09", to: "2026-11-15" }),
          planPeriod({ planId: 9, from: "2026-11-23", to: "2026-11-29" }),
        ],
      }),
      opening({ onOpenDay }),
    );

    month.weeks[3]?.periods[0]?.onOpen();
    month.weeks[2]?.periods[0]?.onOpen();
    month.weeks[4]?.periods[0]?.onOpen();

    expect(onOpenDay.mock.calls).toEqual([
      [PLANS_TODAY],
      ["2026-11-15"],
      ["2026-11-23"],
    ]);
  });

  it("has no routine at all when they are filtered out, in the days and in the rail", () => {
    const month = monthModel(
      PLANS_TODAY,
      NOVEMBER,
      facts({
        occurrences: [
          routine("Vacuum", "2026-11-11"),
          timed("Team meeting", "2026-11-11", "10:00", "11:00"),
        ],
        periods: [planPeriod(), MONTH_OF_SHEETS],
        routinesShown: false,
      }),
      opening(),
    );

    expect(month.weeks.flatMap((week) => week.periods)).toEqual([]);
    expect(
      month.weeks
        .flatMap((week) => week.days)
        .flatMap((day) => day.entries.map((entry) => entry.title)),
    ).toEqual(["Team meeting"]);
  });
});

describe("the week", () => {
  it("holds its seven days, none of them outside, with today marked", () => {
    const week = weekModel(WEEK, facts(), opening());

    expect(week.days.map((day) => [day.key, day.heading])).toEqual([
      ["2026-11-16", "Mon 16"],
      ["2026-11-17", "Tue 17"],
      ["2026-11-18", "Wed 18"],
      ["2026-11-19", "Thu 19"],
      ["2026-11-20", "Fri 20"],
      ["2026-11-21", "Sat 21"],
      ["2026-11-22", "Sun 22"],
    ]);
    expect(week.days.some((day) => day.outside)).toBe(false);
    expect(week.days.filter((day) => day.today).map((day) => day.key)).toEqual([
      PLANS_TODAY,
    ]);
    expect(week.periods).toEqual([]);
  });

  it("keeps the days of another month inside, on a week across two months", () => {
    const week = weekModel(
      viewRange("week", "2026-12-01").days,
      facts(),
      opening(),
    );

    expect(week.days.map((day) => day.label)).toEqual([
      "Mon 30 Nov",
      "Tue 1 Dec",
      "Wed 2 Dec",
      "Thu 3 Dec",
      "Fri 4 Dec",
      "Sat 5 Dec",
      "Sun 6 Dec",
    ]);
    expect(week.days.some((day) => day.outside)).toBe(false);
  });

  it("writes every routine of a day by its name, also on a day that already has other routines", () => {
    const week = weekModel(
      WEEK,
      facts({
        occurrences: [
          routine("Vacuum", PLANS_TODAY),
          routine("Clean", PLANS_TODAY, { state: "missed" }),
          routine("Water the plants", PLANS_TODAY),
          routine("Stretching", PLANS_TODAY, { category: "other" }),
          timed("Team meeting", PLANS_TODAY, "10:00", "11:00"),
        ],
      }),
      opening(),
    );

    expect(
      week.days
        .find((day) => day.key === PLANS_TODAY)
        ?.entries.map((entry) => entry.title),
    ).toEqual([
      "Clean",
      "Stretching",
      "Vacuum",
      "Water the plants",
      "Team meeting",
    ]);
  });

  it("lists the routines to do on any day of that week, and opens the day to act on", () => {
    const onOpenDay = vi.fn();
    const week = weekModel(
      WEEK,
      facts({
        periods: [
          planPeriod(),
          MONTH_OF_SHEETS,
          planPeriod({ planId: 9, from: "2026-11-23", to: "2026-11-29" }),
        ],
      }),
      opening({ onOpenDay }),
    );

    expect(week.periods.map((period) => period.title)).toEqual([
      "Change the sheets",
      "Stretching",
    ]);

    week.periods[1]?.onOpen();
    week.days[4]?.onOpen();

    expect(onOpenDay.mock.calls).toEqual([[PLANS_TODAY], ["2026-11-20"]]);
  });

  it("has neither day nor period without days", () => {
    expect(
      weekModel([], facts({ periods: [planPeriod()] }), opening()),
    ).toEqual({ days: [], periods: [] });
  });
});

describe("the detail of a day", () => {
  const busy = facts({
    occurrences: [
      RUN,
      automaticOccurrence("workouts", "Legs and core", DAY),
      automaticOccurrence("outings", "Dinner with Anne", DAY, {
        allDay: false,
        startTime: "19:30",
        endTime: "23:45",
      }),
      timed("Team meeting", DAY, "10:00", "11:00"),
      automaticOccurrence("belgianHolidays", "Bank holiday", DAY),
      routine("Vacuum", DAY),
      routine("Clean", DAY),
    ],
    weights: [{ date: DAY, weightKg: 81.4, estimated: false }],
  });

  it("groups the items of the day in the fixed order of the groups", () => {
    const detail = dayDetail(busy, DAY);

    expect(detail.day).toBe(DAY);
    expect(
      detail.groups.map(({ group, items }) => [group, titles(items)]),
    ).toEqual([
      ["routine", ["Clean", "Vacuum"]],
      ["event", ["Team meeting", "Bank holiday"]],
      ["outing", ["Dinner with Anne"]],
      ["activity", ["Run", "Legs and core"]],
    ]);
    expect(detail.weight).toBe("81.4 kg");
    expect(detail.periods).toEqual([]);
  });

  it("leaves out a group without an item", () => {
    const detail = dayDetail(
      facts({ occurrences: [RUN, routine("Vacuum", DAY)] }),
      DAY,
    );

    expect(detail.groups.map(({ group }) => group)).toEqual([
      "routine",
      "activity",
    ]);
  });

  it("is empty on a day with nothing", () => {
    expect(dayDetail(busy, "2026-11-14")).toEqual({
      day: "2026-11-14",
      weight: null,
      groups: [],
      periods: [],
    });
  });

  it("lists a frequency routine on every day of its period, and on no other day", () => {
    const shown = facts({ periods: [MONTH_OF_SHEETS, planPeriod()] });
    const titlesOn = (day: CalendarDateText): string[] =>
      titles(dayDetail(shown, day).periods);
    const november = Array.from({ length: 30 }, (_, index) =>
      addDays("2026-11-01", index),
    );

    expect(november.at(-1)).toBe("2026-11-30");
    for (const day of november) {
      expect(titlesOn(day), day).toContain("Change the sheets");
    }
    expect(
      november.filter((day) => titlesOn(day).includes("Stretching")),
    ).toEqual([
      "2026-11-16",
      "2026-11-17",
      "2026-11-18",
      "2026-11-19",
      "2026-11-20",
      "2026-11-21",
      "2026-11-22",
    ]);
    expect(titlesOn("2026-10-31")).toEqual([]);
    expect(titlesOn("2026-12-01")).toEqual([]);
  });

  it("keeps the period of a frequency whole, with the occurrence to act on", () => {
    const period = planPeriod();
    const detail = dayDetail(facts({ periods: [period] }), "2026-11-20");

    expect(detail.periods).toEqual([period]);
    expect(detail.periods[0]?.toActOn?.onAnyDay).toBe(true);
  });

  it("has neither routine nor period when they are filtered out", () => {
    const detail = dayDetail(
      {
        ...busy,
        periods: [planPeriod({ from: "2026-11-09", to: "2026-11-15" })],
        routinesShown: false,
      },
      DAY,
    );

    expect(detail.groups.map(({ group }) => group)).toEqual([
      "event",
      "outing",
      "activity",
    ]);
    expect(detail.periods).toEqual([]);
    expect(detail.weight).toBe("81.4 kg");
  });
});
