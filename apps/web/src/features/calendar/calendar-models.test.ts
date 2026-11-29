import type { CalendarsResponse, Occurrence } from "@lifeos/contracts";
import { describe, expect, it, vi } from "vitest";
import {
  automaticOccurrence,
  automaticSources,
  defaultCalendars,
} from "../../../test/fake-calendar-api";
import { planOccurrence } from "../plans/plan-samples";
import { directoryOf } from "./calendar-directory";
import { monthGridModel, timeGridModel } from "./calendar-grid-model";
import {
  rangeLabel,
  resolveDate,
  resolveView,
  shiftedDate,
  viewOptions,
  viewRange,
  weeksOf,
} from "./calendar-view";
import {
  allDayBars,
  busyHours,
  daySegments,
  densityOf,
  durationMinutes,
  isShownInTimeGrid,
  limitBars,
  placeInLanes,
} from "./event-layout";
import {
  occurrenceDetail,
  occurrenceTimeText,
  occurrenceWhenText,
} from "./occurrence-detail";

const CALENDARS: CalendarsResponse = {
  calendars: defaultCalendars(),
  sources: automaticSources(),
};
const directory = directoryOf(CALENDARS);

function timed(
  title: string,
  startDate: string,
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
  startDate: string,
  endDate = startDate,
): Occurrence {
  return timed(title, startDate, "00:00", null, {
    allDay: true,
    startTime: null,
    endDate,
    calendarId: 1,
  });
}

const WEEK = viewRange("week", "2026-11-14").days;

describe("calendar views", () => {
  it("shows one day, Monday to Friday, Monday to Sunday, or whole weeks around a month", () => {
    expect(viewRange("day", "2026-11-14")).toEqual({
      from: "2026-11-14",
      to: "2026-11-14",
      days: ["2026-11-14"],
    });
    expect(viewRange("workWeek", "2026-11-14")).toMatchObject({
      from: "2026-11-09",
      to: "2026-11-13",
    });
    expect(viewRange("week", "2026-11-14")).toMatchObject({
      from: "2026-11-09",
      to: "2026-11-15",
    });
    expect(viewRange("month", "2026-11-14")).toMatchObject({
      from: "2026-10-26",
      to: "2026-12-06",
    });
    expect(viewRange("month", "2026-11-14").days).toHaveLength(42);
    expect(viewRange("month", "2027-02-10").days).toHaveLength(28);
  });

  it("moves by a day, a week or a month", () => {
    expect(shiftedDate("day", "2026-11-14", 1)).toBe("2026-11-15");
    expect(shiftedDate("week", "2026-11-14", -1)).toBe("2026-11-07");
    expect(shiftedDate("workWeek", "2026-11-14", 1)).toBe("2026-11-21");
    expect(shiftedDate("month", "2026-11-14", 1)).toBe("2026-12-14");
    expect(shiftedDate("month", "2026-01-31", 1)).toBe("2026-02-28");
  });

  it("labels the period shown", () => {
    expect(rangeLabel("day", "2026-11-14")).toBe("Sat 14 Nov 2026");
    expect(rangeLabel("week", "2026-11-14")).toBe("9 – 15 Nov 2026");
    expect(rangeLabel("workWeek", "2026-12-01")).toBe("30 Nov – 4 Dec 2026");
    expect(rangeLabel("month", "2026-11-14")).toBe("November 2026");
  });

  it("defaults to the week on a desktop and to the day on a narrow screen", () => {
    expect(resolveView(null, false)).toBe("week");
    expect(resolveView("workWeek", false)).toBe("workWeek");
    expect(resolveView("fortnight", false)).toBe("week");
    expect(resolveView(null, true)).toBe("day");
    expect(resolveView("week", true)).toBe("day");
    expect(resolveView("month", true)).toBe("month");
  });

  it("offers four views on a desktop, day and month on a narrow screen", () => {
    expect(viewOptions(false).map((option) => option.label)).toEqual([
      "Day",
      "Work week",
      "Week",
      "Month",
    ]);
    expect(viewOptions(true).map((option) => option.label)).toEqual([
      "Day",
      "Month",
    ]);
  });

  it("falls back to today for a date that is missing or does not exist", () => {
    expect(resolveDate("2026-12-01", "2026-11-14")).toBe("2026-12-01");
    expect(resolveDate(null, "2026-11-14")).toBe("2026-11-14");
    expect(resolveDate("2026-02-30", "2026-11-14")).toBe("2026-11-14");
    expect(resolveDate("tomorrow", "2026-11-14")).toBe("2026-11-14");
  });

  it("cuts days into weeks", () => {
    expect(weeksOf(viewRange("month", "2026-11-14").days)).toHaveLength(6);
  });
});

describe("the layout of timed events", () => {
  it("measures an event, an open-ended one and one that crosses midnight", () => {
    expect(
      durationMinutes(timed("Meeting", "2026-11-12", "10:00", "11:30")),
    ).toBe(90);
    expect(durationMinutes(timed("Evening", "2026-11-13", "19:30", null))).toBe(
      60,
    );
    expect(
      durationMinutes(
        timed("Evening", "2026-11-13", "19:30", "01:00", {
          endDate: "2026-11-14",
        }),
      ),
    ).toBe(330);
  });

  it("splits an event that crosses midnight between its two days", () => {
    const evening = timed("Evening", "2026-11-13", "19:30", "01:00", {
      endDate: "2026-11-14",
    });

    expect(daySegments([evening], "2026-11-13")).toMatchObject([
      { startMinute: 1170, endMinute: 1440 },
    ]);
    expect(daySegments([evening], "2026-11-14")).toMatchObject([
      { startMinute: 0, endMinute: 60 },
    ]);
    expect(daySegments([evening], "2026-11-15")).toEqual([]);
  });

  it("leaves an event that ends at midnight out of the next day", () => {
    const concert = timed("Concert", "2026-11-13", "20:00", "00:00", {
      endDate: "2026-11-14",
    });

    expect(daySegments([concert], "2026-11-13")).toMatchObject([
      { startMinute: 1200, endMinute: 1440 },
    ]);
    expect(daySegments([concert], "2026-11-14")).toEqual([]);
  });

  it("keeps all-day events and events of 24 hours or more out of the time grid", () => {
    const long = timed("Conference", "2026-11-12", "09:00", "09:00", {
      endDate: "2026-11-13",
    });

    expect(isShownInTimeGrid(allDay("Trip", "2026-11-12"))).toBe(false);
    expect(isShownInTimeGrid(long)).toBe(false);
    expect(
      daySegments([long, allDay("Trip", "2026-11-12")], "2026-11-12"),
    ).toEqual([]);
  });

  it("puts overlapping events side by side, and gives a lane back once it is free", () => {
    const placed = placeInLanes(
      daySegments(
        [
          timed("Site visit", "2026-11-12", "13:00", "15:00"),
          timed("Supplier call", "2026-11-12", "14:00", "14:30"),
          timed("Budget review", "2026-11-12", "14:00", "15:30"),
          timed("Gym", "2026-11-12", "18:00", "19:00"),
        ],
        "2026-11-12",
      ),
    );

    expect(
      placed.map((segment) => [
        segment.occurrence.title,
        segment.lane,
        segment.lanes,
      ]),
    ).toEqual([
      ["Site visit", 0, 3],
      ["Budget review", 1, 3],
      ["Supplier call", 2, 3],
      ["Gym", 0, 1],
    ]);
  });

  it("reuses the first free lane inside a group of overlapping events", () => {
    const placed = placeInLanes(
      daySegments(
        [
          timed("A", "2026-11-12", "09:00", "12:00"),
          timed("B", "2026-11-12", "09:00", "10:00"),
          timed("C", "2026-11-12", "10:00", "11:00"),
        ],
        "2026-11-12",
      ),
    );

    expect(
      placed.map((segment) => [
        segment.occurrence.title,
        segment.lane,
        segment.lanes,
      ]),
    ).toEqual([
      ["A", 0, 2],
      ["B", 1, 2],
      ["C", 1, 2],
    ]);
  });

  it("treats a very short event as half an hour when looking for overlaps", () => {
    const placed = placeInLanes(
      daySegments(
        [
          timed("Call", "2026-11-12", "09:00", "09:05"),
          timed("Next call", "2026-11-12", "09:10", "09:40"),
        ],
        "2026-11-12",
      ),
    );

    expect(placed.map((segment) => segment.lanes)).toEqual([2, 2]);
  });

  it("marks the hours an event touches as busy", () => {
    const segments = daySegments(
      [
        timed("Meeting", "2026-11-12", "10:00", "11:00"),
        timed("Lunch", "2026-11-12", "12:30", "14:15"),
      ],
      "2026-11-12",
    );

    expect([...busyHours(segments)].sort((a, b) => a - b)).toEqual([
      10, 12, 13, 14,
    ]);
  });

  it("chooses how much a card shows from its length", () => {
    expect(densityOf(30)).toBe("line");
    expect(densityOf(44)).toBe("line");
    expect(densityOf(45)).toBe("short");
    expect(densityOf(60)).toBe("regular");
    expect(densityOf(89)).toBe("regular");
    expect(densityOf(90)).toBe("tall");
  });
});

describe("the layout of all-day events", () => {
  it("spans a bar over its days and clips it to the days shown", () => {
    const bars = allDayBars(
      [
        allDay("Armistice Day", "2026-11-11"),
        allDay("Weekend", "2026-11-13", "2026-11-16"),
        allDay("Before", "2026-11-07", "2026-11-09"),
        allDay("Elsewhere", "2026-11-20"),
      ],
      WEEK,
    );

    expect(
      bars.map((bar) => [
        bar.occurrence.title,
        bar.column,
        bar.span,
        bar.lane,
        bar.continuesBefore,
        bar.continuesAfter,
      ]),
    ).toEqual([
      ["Before", 0, 1, 0, true, false],
      ["Armistice Day", 2, 1, 0, false, false],
      ["Weekend", 4, 3, 0, false, true],
    ]);
  });

  it("stacks bars that share a day", () => {
    const bars = allDayBars(
      [
        allDay("Trip", "2026-11-10", "2026-11-12"),
        allDay("Armistice Day", "2026-11-11"),
        allDay("Birthday", "2026-11-12"),
      ],
      WEEK,
    );

    expect(bars.map((bar) => [bar.occurrence.title, bar.lane])).toEqual([
      ["Trip", 0],
      ["Armistice Day", 1],
      ["Birthday", 1],
    ]);
  });

  it("shows an event of 24 hours or more as a bar", () => {
    const conference = timed("Conference", "2026-11-12", "09:00", "17:00", {
      endDate: "2026-11-13",
    });

    expect(allDayBars([conference], WEEK)).toMatchObject([
      { column: 3, span: 2 },
    ]);
  });

  it("keeps three lines at most, counting what is hidden per day", () => {
    const sameDay = ["A", "B", "C", "D", "E"].map((title) =>
      allDay(title, "2026-11-11"),
    );
    const limited = limitBars(allDayBars(sameDay, WEEK), WEEK.length);

    expect(limited.lanes).toBe(3);
    expect(limited.bars.map((bar) => bar.occurrence.title)).toEqual(["A", "B"]);
    expect(limited.hidden).toEqual([{ column: 2, count: 3 }]);
    expect(
      limitBars(allDayBars(sameDay.slice(0, 3), WEEK), WEEK.length),
    ).toMatchObject({ lanes: 3, hidden: [] });
  });

  it("shows every all-day item when one day is shown, so that each can be opened", () => {
    const oneDay = ["2026-11-11"];
    const sameDay = ["A", "B", "C", "D", "E"].map((title) =>
      allDay(title, "2026-11-11"),
    );
    const limited = limitBars(allDayBars(sameDay, oneDay), oneDay.length);

    expect(limited.lanes).toBe(5);
    expect(limited.bars.map((bar) => bar.occurrence.title)).toEqual([
      "A",
      "B",
      "C",
      "D",
      "E",
    ]);
    expect(limited.hidden).toEqual([]);
  });
});

describe("texts of an occurrence", () => {
  const run = automaticOccurrence("runs", "Run", "2026-11-12", {
    allDay: false,
    startTime: "18:30",
    endTime: "19:14",
    run: { distanceM: 8200, durationSeconds: 2640, paceSecondsPerKm: 322 },
  });

  it("writes the time range on 24 hours with an en dash", () => {
    expect(
      occurrenceTimeText(timed("Meeting", "2026-11-12", "08:00", "10:00")),
    ).toBe("08:00–10:00");
    expect(
      occurrenceTimeText(timed("Evening", "2026-11-12", "19:30", null)),
    ).toBe("19:30");
    expect(occurrenceTimeText(allDay("Trip", "2026-11-12"))).toBe("All day");
  });

  it("says when it happens, on one day or across days", () => {
    expect(occurrenceWhenText(allDay("Holiday", "2026-11-11"))).toBe(
      "Wed 11 Nov 2026",
    );
    expect(occurrenceWhenText(allDay("Trip", "2026-11-13", "2026-11-15"))).toBe(
      "Fri 13 Nov – Sun 15 Nov",
    );
    expect(occurrenceWhenText(run)).toBe("Thu 12 Nov · 18:30–19:14");
    expect(
      occurrenceWhenText(
        timed("Evening", "2026-11-13", "19:30", "01:00", {
          endDate: "2026-11-14",
        }),
      ),
    ).toBe("Fri 13 Nov 19:30 – Sat 14 Nov 01:00");
    expect(
      occurrenceWhenText(timed("Evening", "2026-11-13", "19:30", null)),
    ).toBe("Fri 13 Nov · 19:30");
  });

  it("describes a run, a holiday and an outing for the detail card", () => {
    expect(occurrenceDetail(run, directory)).toEqual({
      tone: "activity",
      calendar: "Runs",
      title: "Run",
      lines: ["Thu 12 Nov · 18:30–19:14", "8.2 km · 5:22 /km · 44 min"],
    });
    expect(
      occurrenceDetail(
        automaticOccurrence("belgianHolidays", "Armistice Day", "2026-11-11"),
        directory,
      ),
    ).toEqual({
      tone: "neutral",
      calendar: "Belgian holidays",
      title: "Armistice Day",
      lines: ["Wed 11 Nov 2026", "Public holiday in Belgium"],
    });
    expect(
      occurrenceDetail(
        automaticOccurrence("outings", "Dinner with Anne", "2026-11-13", {
          allDay: false,
          startTime: "19:30",
          endTime: "23:45",
        }),
        directory,
      ),
    ).toMatchObject({
      tone: "social",
      calendar: "Outings",
      lines: ["Fri 13 Nov · 19:30–23:45"],
    });
  });

  it("falls back to a neutral calendar while the calendars are not loaded", () => {
    expect(directoryOf(undefined)(run)).toEqual({
      name: "Calendar",
      tone: "neutral",
    });
  });
});

describe("timeGridModel", () => {
  const NOW = { date: "2026-11-14", minute: 11 * 60 + 42 };
  const run = automaticOccurrence("runs", "Run", "2026-11-12", {
    allDay: false,
    startTime: "07:00",
    endTime: "08:30",
    run: { distanceM: 8200, durationSeconds: 5400, paceSecondsPerKm: 322 },
  });

  function model(
    occurrences: readonly Occurrence[],
    onOpen = vi.fn(),
    onOpenDay = vi.fn(),
  ) {
    return timeGridModel({
      days: WEEK,
      occurrences,
      directory,
      now: NOW,
      onOpen,
      onOpenDay,
    });
  }

  it("heads the days, marks today and places the current time", () => {
    const grid = model([]);

    expect(grid.days.map((day) => day.heading)).toEqual([
      "Mon 9",
      "Tue 10",
      "Wed 11",
      "Thu 12",
      "Fri 13",
      "Sat 14",
      "Sun 15",
    ]);
    expect(grid.days.map((day) => day.today)).toEqual([
      false,
      false,
      false,
      false,
      false,
      true,
      false,
    ]);
    expect(grid.days[5]?.nowHours).toBeCloseTo(11.7);
    expect(grid.days[0]?.nowHours).toBeUndefined();
    expect(grid.nowLabel).toBe("11:42");
  });

  it("marks the day of a Belgian holiday, and no day without one", () => {
    const armistice = automaticOccurrence(
      "belgianHolidays",
      "Armistice Day",
      "2026-11-11",
    );

    expect(model([armistice, run]).days.map((day) => day.holiday)).toEqual([
      false,
      false,
      true,
      false,
      false,
      false,
      false,
    ]);
    expect(model([run]).days.some((day) => day.holiday)).toBe(false);
  });

  it("keeps the events of a holiday in its column", () => {
    const grid = model([
      automaticOccurrence("belgianHolidays", "Armistice Day", "2026-11-11"),
      {
        ...run,
        key: "run-on-armistice",
        startDate: "2026-11-11",
        endDate: "2026-11-11",
      },
    ]);

    expect(grid.days[2]).toMatchObject({ holiday: true });
    expect(grid.days[2]?.blocks.map((block) => block.title)).toEqual(["Run"]);
    expect(grid.bars.map((bar) => bar.title)).toEqual(["Armistice Day"]);
  });

  it("has no current time when today is not shown", () => {
    expect(
      timeGridModel({
        days: viewRange("week", "2026-11-21").days,
        occurrences: [],
        directory,
        now: NOW,
        onOpen: vi.fn(),
        onOpenDay: vi.fn(),
      }).nowLabel,
    ).toBeUndefined();
  });

  it("builds a card with its calendar colour, its time and its name for assistive technology", () => {
    const onOpen = vi.fn();
    const meeting = timed("Team meeting", "2026-11-09", "10:00", "11:00");
    const [card] = model([meeting], onOpen).days[0]?.blocks ?? [];
    const anchor = document.createElement("button");

    expect(card).toMatchObject({
      tone: "drinks",
      title: "Team meeting",
      time: "10:00–11:00",
      label: "Team meeting, 10:00–11:00, Professional",
      startHours: 10,
      lengthHours: 1,
      lane: 0,
      lanes: 1,
      density: "regular",
    });

    card?.onOpen(anchor);

    expect(onOpen).toHaveBeenCalledWith(meeting, anchor);
  });

  it("gives a plan the colour of its category, its mark and its state in its name", () => {
    const gym = automaticOccurrence("plans", "Home routine", "2026-11-09", {
      allDay: false,
      startTime: "18:30",
      endTime: "19:30",
      plan: planOccurrence({
        category: "gym",
        title: "Home routine",
        dueOn: "2026-11-09",
        startTime: "18:30",
        endTime: "19:30",
        state: "done",
        doneOn: "2026-11-09",
      }),
    });
    const goal = automaticOccurrence("plans", "Weekly reading", "2026-11-15", {
      plan: planOccurrence({
        category: "reading",
        title: "Weekly reading",
        dueOn: "2026-11-15",
        goal: {
          period: "week",
          unit: "pages",
          target: 100,
          amount: 40,
          percent: 40,
        },
      }),
    });
    const built = model([gym, goal]);

    expect(built.days[0]?.blocks[0]).toMatchObject({
      tone: "gym",
      title: "Home routine",
      mark: "done",
      markLabel: "Done on Mon 9 Nov",
      label: "Home routine, 18:30–19:30, Plans, Done on Mon 9 Nov",
    });
    expect(built.bars[0]).toMatchObject({
      tone: "learning",
      title: "Weekly reading · 40 %",
      label: "Weekly reading · 40 %, all day, Plans",
    });
    expect(built.bars[0]).not.toHaveProperty("mark");
    expect(occurrenceDetail(gym, directory)).toEqual({
      tone: "gym",
      calendar: "Plans",
      title: "Home routine",
      lines: ["Mon 9 Nov · 18:30–19:30"],
      state: { mark: "done", label: "Done on Mon 9 Nov" },
    });
    expect(occurrenceDetail(goal, directory)).toMatchObject({
      tone: "learning",
      lines: ["Sun 15 Nov 2026", "40 of 100 pages · 40 %"],
      state: { mark: "planned", label: "Planned" },
    });
  });

  function allDayPlan(
    title: string,
    startDate: string,
    state: "planned" | "done" | "declined" | "postponed" | "missed",
  ): Occurrence {
    return automaticOccurrence("plans", title, startDate, {
      plan: planOccurrence({ title, dueOn: startDate, state }),
    });
  }

  it("folds the all-day plans of a day into one line with their marks, which opens the day", () => {
    const onOpen = vi.fn();
    const onOpenDay = vi.fn();
    const sunday = "2026-11-15";
    const built = model(
      [
        allDayPlan("Vacuum", sunday, "postponed"),
        allDayPlan("Long run", sunday, "planned"),
        allDayPlan("Weekly reading", sunday, "done"),
      ],
      onOpen,
      onOpenDay,
    );
    const [line, ...others] = built.bars;

    expect(others).toEqual([]);
    expect(line).toMatchObject({
      key: `plans@${sunday}`,
      tone: "home",
      title: "Plans · 3",
      label:
        "3 plans on Sun 15 Nov: Long run, Planned; Vacuum, Postponed; Weekly reading, Done",
      column: 6,
      span: 1,
      lane: 0,
    });
    expect(line?.marks?.map((mark) => mark.state)).toEqual([
      "planned",
      "postponed",
      "done",
    ]);
    expect(line).not.toHaveProperty("mark");
    expect(built.barLanes).toBe(1);

    line?.onOpen(document.createElement("button"));
    expect(onOpenDay).toHaveBeenCalledWith(sunday);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("gives the plans a line of their own under the other all-day items, whatever their number", () => {
    const friday = "2026-11-13";
    const built = model([
      ...["A", "B", "C", "D", "E"].map((title) => allDay(title, friday)),
      allDayPlan("Vacuum", friday, "missed"),
      allDayPlan("Clean", friday, "declined"),
    ]);

    expect(built.bars.map((bar) => [bar.title, bar.lane])).toEqual([
      ["A", 0],
      ["B", 1],
      ["Plans · 2", 3],
    ]);
    expect(built.more?.map((more) => [more.label, more.lane])).toEqual([
      ["+ 3 more", 2],
    ]);
    expect(built.barLanes).toBe(4);
  });

  it("keeps a single all-day plan under its own name, opening its details", () => {
    const onOpen = vi.fn();
    const vacuum = allDayPlan("Vacuum", "2026-11-10", "declined");
    const built = model([allDay("Trip", "2026-11-10"), vacuum], onOpen);
    const plan = built.bars.find((bar) => bar.title === "Vacuum");
    const anchor = document.createElement("button");

    expect(plan).toMatchObject({
      tone: "home",
      mark: "declined",
      label: "Vacuum, all day, Plans, Declined",
      lane: 1,
    });
    expect(plan).not.toHaveProperty("marks");
    expect(built.barLanes).toBe(2);
    plan?.onOpen(anchor);
    expect(onOpen).toHaveBeenCalledWith(vacuum, anchor);
  });

  it("does not fold in the day view, where every item has its own line", () => {
    const sunday = "2026-11-15";
    const built = timeGridModel({
      days: [sunday],
      occurrences: [
        allDayPlan("Vacuum", sunday, "postponed"),
        allDayPlan("Long run", sunday, "planned"),
      ],
      directory,
      now: NOW,
      onOpen: vi.fn(),
      onOpenDay: vi.fn(),
    });

    expect(built.bars.map((bar) => bar.title)).toEqual(["Long run", "Vacuum"]);
    expect(built.barLanes).toBe(2);
  });

  it("leaves a timed plan at its hour, out of the folded line", () => {
    const sunday = "2026-11-15";
    const built = model([
      allDayPlan("Vacuum", sunday, "planned"),
      allDayPlan("Long run", sunday, "planned"),
      automaticOccurrence("plans", "Home routine", sunday, {
        allDay: false,
        startTime: "18:30",
        endTime: "19:30",
        plan: planOccurrence({
          category: "gym",
          title: "Home routine",
          dueOn: sunday,
          startTime: "18:30",
          endTime: "19:30",
        }),
      }),
    ]);

    expect(built.bars.map((bar) => bar.title)).toEqual(["Plans · 2"]);
    expect(built.days[6]?.blocks.map((block) => block.title)).toEqual([
      "Home routine",
    ]);
  });

  it("adds the figures of a run to a card that is long enough", () => {
    const short = { ...run, key: "short", endTime: "07:44" };
    const blocks = model([
      run,
      { ...short, startDate: "2026-11-10", endDate: "2026-11-10" },
    ]).days;

    expect(blocks[3]?.blocks[0]?.detail).toBe("8.2 km · 5:22 /km");
    expect(blocks[1]?.blocks[0]?.detail).toBeUndefined();
  });

  it("marks busy hours and turns all-day events into bars", () => {
    const grid = model([
      timed("Team meeting", "2026-11-09", "10:00", "11:00"),
      automaticOccurrence("belgianHolidays", "Armistice Day", "2026-11-11"),
    ]);

    expect([...(grid.days[0]?.busyHours ?? [])]).toEqual([10]);
    expect(grid.bars).toMatchObject([
      {
        tone: "neutral",
        title: "Armistice Day",
        label: "Armistice Day, all day, Belgian holidays",
        column: 2,
        span: 1,
        lane: 0,
      },
    ]);
    expect(grid.barLanes).toBe(1);
  });

  it("counts the all-day events that do not fit and opens their day", () => {
    const onOpenDay = vi.fn();
    const grid = model(
      ["A", "B", "C", "D"].map((title) => allDay(title, "2026-11-11")),
      vi.fn(),
      onOpenDay,
    );

    expect(grid.more).toMatchObject([
      { column: 2, lane: 2, label: "+ 2 more" },
    ]);

    grid.more?.[0]?.onOpen();

    expect(onOpenDay).toHaveBeenCalledWith("2026-11-11");
  });
});

describe("monthGridModel", () => {
  function model(occurrences: readonly Occurrence[], foldPlans = true) {
    const handlers = { onOpen: vi.fn(), onOpenDay: vi.fn(), onCreate: vi.fn() };
    return {
      handlers,
      grid: monthGridModel({
        date: "2026-11-14",
        days: viewRange("month", "2026-11-14").days,
        occurrences,
        directory,
        today: "2026-11-14",
        foldPlans,
        ...handlers,
      }),
    };
  }

  function monthPlan(
    title: string,
    startDate: string,
    state: "planned" | "done" | "declined" | "postponed" | "missed",
    startTime?: string,
  ): Occurrence {
    return automaticOccurrence("plans", title, startDate, {
      ...(startTime === undefined
        ? {}
        : { allDay: false, startTime, endTime: "19:30" }),
      plan: planOccurrence({
        title,
        dueOn: startDate,
        state,
        ...(startTime === undefined ? {} : { startTime, endTime: "19:30" }),
      }),
    });
  }

  function cells(grid: ReturnType<typeof model>["grid"]) {
    return grid.weeks.flatMap((week) => week.cells);
  }

  function bars(grid: ReturnType<typeof model>["grid"]) {
    return grid.weeks.flatMap((week) =>
      week.bars.map((bar) => [
        week.key,
        bar.title,
        bar.column,
        bar.span,
        bar.lane,
        bar.continuesBefore,
        bar.continuesAfter,
      ]),
    );
  }

  it("lays out whole weeks from Monday, marking today and the other months", () => {
    const { grid } = model([]);

    expect(grid.weekdays).toEqual([
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
    ]);
    expect(grid.weeks).toHaveLength(6);
    expect(grid.weeks.map((week) => week.key)).toEqual([
      "2026-10-26",
      "2026-11-02",
      "2026-11-09",
      "2026-11-16",
      "2026-11-23",
      "2026-11-30",
    ]);
    expect(cells(grid)[0]).toMatchObject({
      key: "2026-10-26",
      dayNumber: "26",
      outside: true,
    });
    expect(
      cells(grid)
        .filter((cell) => cell.today)
        .map((cell) => cell.key),
    ).toEqual(["2026-11-14"]);
    expect(cells(grid).filter((cell) => !cell.outside)).toHaveLength(30);
    expect(bars(grid)).toEqual([]);
  });

  it("marks the cell of a Belgian holiday, and no cell for another all-day item", () => {
    const { grid } = model([
      automaticOccurrence("belgianHolidays", "Armistice Day", "2026-11-11"),
      automaticOccurrence("outings", "Bar with friends", "2026-11-13"),
    ]);

    expect(
      cells(grid)
        .filter((cell) => cell.holiday)
        .map((cell) => cell.key),
    ).toEqual(["2026-11-11"]);
    expect(cells(model([]).grid).some((cell) => cell.holiday)).toBe(false);
  });

  it("draws an event of several days as one bar, and keeps timed events as lines by time", () => {
    const { grid } = model([
      timed("Dinner", "2026-11-13", "19:00", "21:00"),
      timed("Dentist", "2026-11-13", "08:30", "09:15"),
      allDay("Weekend", "2026-11-13", "2026-11-15"),
    ]);
    const linesOn = (key: string) =>
      cells(grid)
        .find((cell) => cell.key === key)
        ?.lines.map((line) => [line.title, line.time]);

    expect(bars(grid)).toEqual([
      ["2026-11-09", "Weekend", 4, 3, 0, false, false],
    ]);
    expect(linesOn("2026-11-13")).toEqual([
      ["Dentist", "08:30"],
      ["Dinner", "19:00"],
    ]);
    expect(linesOn("2026-11-14")).toEqual([]);
    expect(linesOn("2026-11-15")).toEqual([]);
  });

  it("cuts a bar at the week boundary and continues it on the next row", () => {
    const { grid } = model([allDay("Holiday", "2026-11-13", "2026-11-24")]);

    expect(bars(grid)).toEqual([
      ["2026-11-09", "Holiday", 4, 3, 0, false, true],
      ["2026-11-16", "Holiday", 0, 7, 0, true, true],
      ["2026-11-23", "Holiday", 0, 2, 0, true, false],
    ]);
  });

  it("continues a bar that began before the first day shown and ends after the last", () => {
    const { grid } = model([allDay("Sabbatical", "2026-10-20", "2026-12-20")]);

    expect(bars(grid)[0]).toEqual([
      "2026-10-26",
      "Sabbatical",
      0,
      7,
      0,
      true,
      true,
    ]);
    expect(bars(grid)).toHaveLength(6);
    expect(bars(grid).at(-1)).toEqual([
      "2026-11-30",
      "Sabbatical",
      0,
      7,
      0,
      true,
      true,
    ]);
  });

  it("stacks bars that share a day in lanes, the earliest first, and reuses a freed lane", () => {
    const { grid } = model([
      allDay("Armistice Day", "2026-11-11"),
      allDay("Trip", "2026-11-10", "2026-11-12"),
      allDay("Birthday", "2026-11-12"),
      allDay("Fair", "2026-11-13", "2026-11-14"),
    ]);

    expect(bars(grid)).toEqual([
      ["2026-11-09", "Trip", 1, 3, 0, false, false],
      ["2026-11-09", "Armistice Day", 2, 1, 1, false, false],
      ["2026-11-09", "Birthday", 3, 1, 1, false, false],
      ["2026-11-09", "Fair", 4, 2, 0, false, false],
    ]);
  });

  it("draws an all-day event of one day as a bar of one day", () => {
    const { grid } = model([
      automaticOccurrence("belgianHolidays", "Armistice Day", "2026-11-11"),
    ]);

    expect(bars(grid)).toEqual([
      ["2026-11-09", "Armistice Day", 2, 1, 0, false, false],
    ]);
    expect(grid.weeks[2]?.bars[0]).toMatchObject({
      tone: "neutral",
      label: "Armistice Day, all day, Belgian holidays",
    });
  });

  it("draws a timed event of 24 hours or more as a bar, and a shorter one over midnight as a line on its first day", () => {
    const { grid } = model([
      timed("Conference", "2026-11-17", "09:00", "17:00", {
        endDate: "2026-11-19",
      }),
      timed("Night out", "2026-11-20", "22:00", "02:00", {
        endDate: "2026-11-21",
      }),
    ]);

    expect(bars(grid)).toEqual([
      ["2026-11-16", "Conference", 1, 3, 0, false, false],
    ]);
    expect(
      cells(grid)
        .filter((cell) => cell.lines.length > 0)
        .map((cell) => [cell.key, cell.lines[0]?.title]),
    ).toEqual([["2026-11-20", "Night out"]]);
  });

  it("opens an event from its line or its bar, opens a day, and creates on a day", () => {
    const meeting = timed("Team meeting", "2026-11-09", "10:00", "11:00");
    const trip = allDay("Trip", "2026-11-10", "2026-11-12");
    const { grid, handlers } = model([meeting, trip]);
    const cell = cells(grid).find((day) => day.key === "2026-11-09");
    const anchor = document.createElement("button");

    cell?.lines[0]?.onOpen(anchor);
    grid.weeks[2]?.bars[0]?.onOpen(anchor);
    cell?.onOpenDay();
    cell?.onCreate();

    expect(cell?.label).toBe("Mon 9 Nov");
    expect(cell?.lines[0]?.label).toBe("Team meeting, 10:00, Professional");
    expect(grid.weeks[2]?.bars[0]?.label).toBe("Trip, all day, My calendar");
    expect(handlers.onOpen).toHaveBeenNthCalledWith(1, meeting, anchor);
    expect(handlers.onOpen).toHaveBeenNthCalledWith(2, trip, anchor);
    expect(handlers.onOpenDay).toHaveBeenCalledWith("2026-11-09");
    expect(handlers.onCreate).toHaveBeenCalledWith("2026-11-09");
  });

  it("folds the plans of a day into one line with their marks, first of its lines, which opens the day", () => {
    const sunday = "2026-11-15";
    const { grid, handlers } = model([
      timed("Brunch", sunday, "11:00", "13:00"),
      allDay("Weekend away", "2026-11-14", sunday),
      monthPlan("Vacuum", sunday, "postponed"),
      monthPlan("Weekly reading", sunday, "done"),
      monthPlan("Home routine", sunday, "planned", "18:30"),
    ]);
    const cell = cells(grid).find((day) => day.key === sunday);
    const [line, ...others] = cell?.lines ?? [];

    expect(line).toMatchObject({
      key: `plans@${sunday}`,
      tone: "home",
      title: "Plans · 3",
      time: "",
      label:
        "3 plans on Sun 15 Nov: Home routine, Planned; Vacuum, Postponed; Weekly reading, Done",
    });
    expect(line?.marks?.map((mark) => mark.state)).toEqual([
      "planned",
      "postponed",
      "done",
    ]);
    expect(line).not.toHaveProperty("mark");
    expect(others.map((other) => other.title)).toEqual(["Brunch"]);
    expect(bars(grid)).toEqual([
      ["2026-11-09", "Weekend away", 5, 2, 0, false, false],
    ]);

    line?.onOpen(document.createElement("button"));
    expect(handlers.onOpenDay).toHaveBeenCalledWith(sunday);
    expect(handlers.onOpen).not.toHaveBeenCalled();
  });

  it("keeps a single plan under its own name: a bar all day, a line at its hour", () => {
    const vacuum = monthPlan("Vacuum", "2026-11-10", "declined");
    const routine = monthPlan("Home routine", "2026-11-12", "done", "18:30");
    const { grid, handlers } = model([vacuum, routine]);
    const line = cells(grid).find((day) => day.key === "2026-11-12")?.lines[0];
    const anchor = document.createElement("button");

    expect(bars(grid)).toEqual([
      ["2026-11-09", "Vacuum", 1, 1, 0, false, false],
    ]);
    expect(grid.weeks[2]?.bars[0]).toMatchObject({
      tone: "home",
      mark: "declined",
    });
    expect(line).toMatchObject({ title: "Home routine", time: "18:30" });
    expect(line).not.toHaveProperty("marks");
    line?.onOpen(anchor);
    expect(handlers.onOpen).toHaveBeenCalledWith(routine, anchor);
  });

  it("folds each day apart and leaves the other days alone", () => {
    const { grid } = model([
      monthPlan("Vacuum", "2026-11-09", "planned"),
      monthPlan("Laundry", "2026-11-09", "missed"),
      monthPlan("Long run", "2026-11-10", "planned"),
      monthPlan("Clean", "2026-11-11", "planned"),
      monthPlan("Shopping", "2026-11-11", "planned"),
      monthPlan("Water plants", "2026-11-11", "done"),
    ]);
    const titlesOn = (key: string) =>
      cells(grid)
        .find((day) => day.key === key)
        ?.lines.map((line) => line.title);

    expect(titlesOn("2026-11-09")).toEqual(["Plans · 2"]);
    expect(titlesOn("2026-11-10")).toEqual([]);
    expect(titlesOn("2026-11-11")).toEqual(["Plans · 3"]);
    expect(bars(grid)).toEqual([
      ["2026-11-09", "Long run", 1, 1, 0, false, false],
    ]);
  });

  it("keeps every plan apart when the days are shown as dots, on a phone", () => {
    const sunday = "2026-11-15";
    const { grid } = model(
      [
        monthPlan("Vacuum", sunday, "planned"),
        monthPlan("Weekly reading", sunday, "planned"),
        monthPlan("Home routine", sunday, "planned", "18:30"),
      ],
      false,
    );

    expect(bars(grid).map(([, title]) => title)).toEqual([
      "Vacuum",
      "Weekly reading",
    ]);
    expect(
      cells(grid)
        .find((day) => day.key === sunday)
        ?.lines.map((line) => line.title),
    ).toEqual(["Home routine"]);
  });
});
