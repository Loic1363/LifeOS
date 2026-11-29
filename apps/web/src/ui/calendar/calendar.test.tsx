import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  NARROW_VIEWPORT_WIDTH,
  setViewportWidth,
} from "../../../test/viewport";
import { defaultScale } from "../../style";
import calendarStyles from "./calendar.module.css?raw";
import type {
  MonthBar,
  MonthCell,
  MonthLine,
  MonthWeek,
  TimeGridBar,
  TimeGridBlock,
  TimeGridDay,
} from "./calendar-types";
import { detailCardPosition, EventDetailCard } from "./EventDetailCard";
import { MonthGrid } from "./MonthGrid";
import { FALLBACK_MONTH_CAPACITY, monthCapacity } from "./month-capacity";
import { dayTones, monthWeekLayout } from "./month-week-layout";
import { TimeGrid } from "./TimeGrid";

const { calendarHours, calendarMetricsPx } = defaultScale;

function ruleOf(selector: string): string {
  const start = calendarStyles.indexOf(`${selector} {`);
  if (start === -1) {
    throw new Error(`No rule for ${selector}`);
  }
  return calendarStyles.slice(start, calendarStyles.indexOf("}", start));
}

function block(overrides: Partial<TimeGridBlock> = {}): TimeGridBlock {
  return {
    key: "meeting",
    tone: "drinks",
    title: "Team meeting",
    time: "10:00–11:00",
    label: "Team meeting, 10:00–11:00, Professional",
    startHours: 10,
    lengthHours: 1,
    lane: 0,
    lanes: 1,
    density: "regular",
    onOpen: vi.fn(),
    ...overrides,
  };
}

function day(overrides: Partial<TimeGridDay> = {}): TimeGridDay {
  return {
    key: "2026-11-16",
    heading: "Mon 16",
    label: "Mon 16 Nov",
    today: false,
    blocks: [],
    busyHours: new Set(),
    ...overrides,
  };
}

function bar(overrides: Partial<TimeGridBar> = {}): TimeGridBar {
  return {
    key: "trip",
    tone: "sleep",
    title: "Trip",
    label: "Trip, all day",
    column: 0,
    span: 2,
    lane: 0,
    continuesBefore: false,
    continuesAfter: false,
    onOpen: vi.fn(),
    ...overrides,
  };
}

const TWO_DAYS = [
  day(),
  day({ key: "2026-11-17", heading: "Tue 17", label: "Tue 17 Nov" }),
];

describe("TimeGrid", () => {
  it("heads each day column and labels the 24 hours", () => {
    render(
      <TimeGrid days={TWO_DAYS} bars={[]} barLanes={0} onCreate={vi.fn()} />,
    );

    expect(
      screen.getByRole("group", { name: "Mon 16 Nov" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Mon 16")).toBeInTheDocument();
    expect(screen.getByText("Tue 17")).toBeInTheDocument();
    expect(screen.getByText("00:00")).toBeInTheDocument();
    expect(screen.getByText("08:00")).toBeInTheDocument();
    expect(screen.getByText("23:00")).toBeInTheDocument();
    expect(screen.queryByText("8 AM")).not.toBeInTheDocument();
  });

  it("opens scrolled to 07:00", () => {
    render(
      <TimeGrid days={TWO_DAYS} bars={[]} barLanes={0} onCreate={vi.fn()} />,
    );

    expect(screen.getByTestId("time-grid-scroller").scrollTop).toBe(
      calendarHours.opensAt * calendarMetricsPx.hourHeight,
    );
  });

  it("marks today's heading and no other", () => {
    render(
      <TimeGrid
        days={[day({ today: true }), ...TWO_DAYS.slice(1)]}
        bars={[]}
        barLanes={0}
        onCreate={vi.fn()}
      />,
    );

    expect(screen.getByText("Mon 16")).toHaveAttribute("aria-current", "date");
    expect(screen.getByText("Tue 17")).not.toHaveAttribute("aria-current");
  });

  it("gives a block and a bar the mark of their state, and none without one", () => {
    render(
      <TimeGrid
        days={[
          day({
            blocks: [
              block({
                key: "gym",
                tone: "gym",
                title: "Home routine",
                label: "Home routine, 18:30–19:30, Plans, Done on Mon 16 Nov",
                mark: "done",
                markLabel: "Done on Mon 16 Nov",
              }),
              block(),
            ],
          }),
        ]}
        bars={[
          bar({
            key: "vacuum",
            tone: "home",
            title: "Vacuum",
            label: "Vacuum, all day, Plans, Missed",
            span: 1,
            mark: "missed",
            markLabel: "Missed",
          }),
        ]}
        barLanes={1}
        onCreate={vi.fn()}
      />,
    );
    const done = screen.getByRole("button", {
      name: "Home routine, 18:30–19:30, Plans, Done on Mon 16 Nov",
    });
    const missed = screen.getByRole("button", {
      name: "Vacuum, all day, Plans, Missed",
    });
    const plain = screen.getByRole("button", {
      name: "Team meeting, 10:00–11:00, Professional",
    });

    expect(done).toHaveAttribute("data-mark", "done");
    expect(done).toHaveAttribute("data-tone", "gym");
    expect(
      within(done).getByRole("img", { name: "Done on Mon 16 Nov" }),
    ).toHaveAttribute("data-state", "done");
    expect(missed).toHaveAttribute("data-mark", "missed");
    expect(missed).toHaveAttribute("data-tone", "home");
    expect(within(missed).getByRole("img", { name: "Missed" })).toBeDefined();
    expect(plain).not.toHaveAttribute("data-mark");
    expect(within(plain).queryByRole("img")).toBeNull();
  });

  it("draws the marks of a folded line of plans, read through its name only", () => {
    const onOpen = vi.fn();
    render(
      <TimeGrid
        days={TWO_DAYS}
        bars={[
          bar({
            key: "plans@2026-11-16",
            tone: "home",
            title: "Plans · 3",
            label:
              "3 plans on Mon 16 Nov: Long run, Planned; Vacuum, Postponed; Weekly reading, Done",
            span: 1,
            marks: [
              { key: "run", state: "planned" },
              { key: "vacuum", state: "postponed" },
              { key: "reading", state: "done" },
            ],
            onOpen,
          }),
        ]}
        barLanes={1}
        onCreate={vi.fn()}
      />,
    );
    const line = screen.getByRole("button", { name: /^3 plans on Mon 16 Nov/ });

    expect(line).toHaveTextContent("Plans · 3");
    expect(
      [...line.querySelectorAll("[data-state]")].map((mark) =>
        mark.getAttribute("data-state"),
      ),
    ).toEqual(["planned", "postponed", "done"]);
    expect(within(line).queryByRole("img")).toBeNull();
    expect(line.querySelector('[aria-hidden="true"]')).not.toBeNull();
    fireEvent.click(line);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("strikes a declined item through and edges a missed one, beyond its mark", () => {
    expect(ruleOf('.toned[data-mark="declined"] .itemTitle')).toContain(
      "line-through",
    );
    expect(ruleOf('.toned[data-mark="missed"]')).toContain(
      "var(--color-status-problem-",
    );
  });

  it("marks the column of a holiday and keeps its events in it", () => {
    render(
      <TimeGrid
        days={[
          day({ holiday: true, blocks: [block()], busyHours: new Set([10]) }),
          ...TWO_DAYS.slice(1),
        ]}
        bars={[
          bar({ title: "Armistice Day", label: "Armistice Day", span: 1 }),
        ]}
        barLanes={1}
        onCreate={vi.fn()}
      />,
    );

    const holiday = screen.getByRole("group", { name: "Mon 16 Nov" });
    expect(holiday).toHaveAttribute("data-holiday", "true");
    expect(
      within(holiday).getByRole("button", {
        name: "Team meeting, 10:00–11:00, Professional",
      }),
    ).toBeInTheDocument();
    expect(
      within(holiday).getAllByRole("button", { name: /^New event on/ }),
    ).toHaveLength(24);
    expect(screen.getByRole("group", { name: "Tue 17 Nov" })).toHaveAttribute(
      "data-holiday",
      "false",
    );
    expect(
      within(screen.getByRole("group", { name: "All day" })).getByRole(
        "button",
        { name: "Armistice Day" },
      ),
    ).toBeInTheDocument();
  });

  it("shades a holiday column with the holiday tint and draws no hatch on it", () => {
    expect(ruleOf('.dayColumn[data-holiday="true"]')).toContain(
      "background: var(--color-calendar-holiday)",
    );
    expect(
      ruleOf('.dayColumn[data-holiday="true"] .slot[data-free="true"]::after'),
    ).toContain("content: none");
    expect(ruleOf('.slot[data-free="true"]::after')).toContain(
      "background: var(--surface-hatched)",
    );
    expect(ruleOf('.monthCell[data-holiday="true"]')).toContain(
      "background: var(--color-calendar-holiday)",
    );
    expect(ruleOf(".event")).toContain("background: var(--tone-tint)");
  });

  it("hatches only the hours without an event", () => {
    render(
      <TimeGrid
        days={[day({ blocks: [block()], busyHours: new Set([10]) })]}
        bars={[]}
        barLanes={0}
        onCreate={vi.fn()}
      />,
    );
    const slot = (time: string) =>
      screen.getByRole("button", {
        name: `New event on Mon 16 Nov at ${time}`,
      });

    expect(slot("09:00")).toHaveAttribute("data-free", "true");
    expect(slot("10:00")).toHaveAttribute("data-free", "false");
    expect(slot("11:00")).toHaveAttribute("data-free", "true");
  });

  it("places an event by its start, its length and its lane", () => {
    render(
      <TimeGrid
        days={[
          day({
            blocks: [
              block({ startHours: 13.5, lengthHours: 0.5, lane: 1, lanes: 3 }),
            ],
          }),
        ]}
        bars={[]}
        barLanes={0}
        onCreate={vi.fn()}
      />,
    );
    const card = screen.getByRole("button", {
      name: "Team meeting, 10:00–11:00, Professional",
    });

    expect(card.style.getPropertyValue("--event-start")).toBe("13.5");
    expect(card.style.getPropertyValue("--event-length")).toBe("0.5");
    expect(card.style.getPropertyValue("--event-lane")).toBe("1");
    expect(card.style.getPropertyValue("--event-lanes")).toBe("3");
    expect(card).toHaveAttribute("data-tone", "drinks");
  });

  it("shows the title, the time range, the detail and a see-details link on a card", () => {
    const onOpen = vi.fn();
    render(
      <TimeGrid
        days={[
          day({
            blocks: [
              block({ density: "tall", detail: "8.2 km · 5:22 /km", onOpen }),
            ],
          }),
        ]}
        bars={[]}
        barLanes={0}
        onCreate={vi.fn()}
      />,
    );
    const card = screen.getByRole("button", { name: /Team meeting/ });

    expect(card).toHaveTextContent("Team meeting");
    expect(card).toHaveTextContent("10:00–11:00");
    expect(card).toHaveTextContent("8.2 km · 5:22 /km");
    expect(card).toHaveTextContent("See details");
    expect(card).toHaveAttribute("data-density", "tall");

    fireEvent.click(card);

    expect(onOpen).toHaveBeenCalledWith(card);
  });

  it("creates at the hour of the clicked slot, and all day from the all-day row", () => {
    const onCreate = vi.fn();
    render(
      <TimeGrid days={TWO_DAYS} bars={[]} barLanes={0} onCreate={onCreate} />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "New event on Tue 17 Nov at 14:00" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "New all-day event on Mon 16 Nov" }),
    );

    expect(onCreate.mock.calls).toEqual([
      ["2026-11-17", 840],
      ["2026-11-16", null],
    ]);
  });

  it("lays all-day bars over their columns and lanes, and opens them", () => {
    const onOpen = vi.fn();
    const onMore = vi.fn();
    render(
      <TimeGrid
        days={TWO_DAYS}
        bars={[bar({ onOpen, continuesAfter: true })]}
        more={[{ column: 1, lane: 2, label: "+ 2 more", onOpen: onMore }]}
        barLanes={3}
        onCreate={vi.fn()}
      />,
    );
    const allDay = screen.getByRole("group", { name: "All day" });
    const trip = within(allDay).getByRole("button", { name: "Trip, all day" });

    expect(trip.style.getPropertyValue("--bar-column")).toBe("1");
    expect(trip.style.getPropertyValue("--bar-span")).toBe("2");
    expect(trip.style.getPropertyValue("--bar-lane")).toBe("1");
    expect(trip).toHaveAttribute("data-continues-after", "true");

    fireEvent.click(trip);
    fireEvent.click(within(allDay).getByRole("button", { name: "+ 2 more" }));

    expect(onOpen).toHaveBeenCalledWith(trip);
    expect(onMore).toHaveBeenCalledOnce();
  });

  it("draws the current time on today's column with its label", () => {
    render(
      <TimeGrid
        days={[day({ today: true, nowHours: 11.7 }), ...TWO_DAYS.slice(1)]}
        bars={[]}
        barLanes={0}
        nowLabel="11:42"
        onCreate={vi.fn()}
      />,
    );

    expect(screen.getAllByTestId("now-line")).toHaveLength(1);
    expect(screen.getByTestId("now-line").style.getPropertyValue("--now")).toBe(
      "11.7",
    );
    expect(screen.getByText("11:42")).toBeInTheDocument();
  });

  it("hides the hour label that the current time label would cover", () => {
    render(
      <TimeGrid
        days={[day({ today: true, nowHours: 12.55 })]}
        bars={[]}
        barLanes={0}
        nowLabel="12:33"
        onCreate={vi.fn()}
      />,
    );

    expect(screen.getByText("12:00").parentElement).toHaveAttribute(
      "data-covered",
      "true",
    );
    expect(screen.getByText("11:00").parentElement).toHaveAttribute(
      "data-covered",
      "false",
    );
  });

  it("drops the square and the link of cards squeezed into three lanes or more", () => {
    render(
      <TimeGrid
        days={[
          day({
            blocks: [
              block({ key: "a", lanes: 3 }),
              block({ key: "b", lanes: 2, label: "Other" }),
            ],
          }),
        ]}
        bars={[]}
        barLanes={0}
        onCreate={vi.fn()}
      />,
    );

    expect(
      screen.getByRole("button", { name: /Team meeting/ }),
    ).toHaveAttribute("data-crowded", "true");
    expect(screen.getByRole("button", { name: "Other" })).toHaveAttribute(
      "data-crowded",
      "false",
    );
  });

  it("draws no current time outside today", () => {
    render(
      <TimeGrid days={TWO_DAYS} bars={[]} barLanes={0} onCreate={vi.fn()} />,
    );

    expect(screen.queryByTestId("now-line")).not.toBeInTheDocument();
  });
});

function line(overrides: Partial<MonthLine> = {}): MonthLine {
  return {
    key: "dinner",
    tone: "sleep",
    title: "Dinner at Mum's",
    time: "19:00",
    label: "Dinner at Mum's, 19:00",
    onOpen: vi.fn(),
    ...overrides,
  };
}

function monthBar(overrides: Partial<MonthBar> = {}): MonthBar {
  return {
    key: "trip",
    tone: "sleep",
    title: "Weekend in the Ardennes",
    label: "Weekend in the Ardennes, all day",
    column: 0,
    span: 1,
    lane: 0,
    continuesBefore: false,
    continuesAfter: false,
    onOpen: vi.fn(),
    ...overrides,
  };
}

function cell(overrides: Partial<MonthCell> = {}): MonthCell {
  return {
    key: "2026-11-16",
    dayNumber: "16",
    label: "Mon 16 Nov",
    outside: false,
    today: false,
    lines: [],
    onOpenDay: vi.fn(),
    onCreate: vi.fn(),
    ...overrides,
  };
}

function week(
  cells: readonly MonthCell[],
  bars: readonly MonthBar[] = [],
): MonthWeek {
  return { key: cells[0]?.key ?? "week", cells, bars };
}

function sevenDays(lines: Record<number, readonly MonthLine[]> = {}) {
  return Array.from({ length: 7 }, (_, column) =>
    cell({
      key: `2026-11-${String(16 + column)}`,
      dayNumber: String(16 + column),
      label: `Day ${String(16 + column)}`,
      lines: lines[column] ?? [],
    }),
  );
}

function lines(count: number): readonly MonthLine[] {
  return Array.from({ length: count }, (_, index) =>
    line({
      key: `line-${String(index)}`,
      title: `Event ${String(index)}`,
      label: `Event ${String(index)}`,
    }),
  );
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

describe("MonthGrid", () => {
  it("gives a line and a bar the mark of their state", () => {
    render(
      <MonthGrid
        weekdays={WEEKDAYS}
        weeks={[
          week(
            [
              cell({
                lines: [
                  line({
                    key: "gym",
                    tone: "gym",
                    title: "Home routine",
                    label: "Home routine, 18:30, Plans, Declined",
                    mark: "declined",
                    markLabel: "Declined",
                  }),
                ],
              }),
            ],
            [
              monthBar({
                key: "clean",
                tone: "home",
                title: "Clean",
                label: "Clean, all day, Plans, Postponed from Mon 16 Nov",
                span: 1,
                mark: "postponed",
                markLabel: "Postponed from Mon 16 Nov",
              }),
            ],
          ),
        ]}
      />,
    );
    const declined = screen.getByRole("button", {
      name: "Home routine, 18:30, Plans, Declined",
    });
    const postponed = screen.getByRole("button", {
      name: "Clean, all day, Plans, Postponed from Mon 16 Nov",
    });

    expect(declined).toHaveAttribute("data-mark", "declined");
    expect(
      within(declined).getByRole("img", { name: "Declined" }),
    ).toBeDefined();
    expect(postponed).toHaveAttribute("data-mark", "postponed");
    expect(postponed).toHaveAttribute("data-tone", "home");
  });

  it("draws a folded line of plans with its marks, read through its name only, as one of the lines of the day", () => {
    const onOpen = vi.fn();
    render(
      <MonthGrid
        weekdays={WEEKDAYS}
        weeks={[
          week([
            cell({
              lines: [
                line({
                  key: "plans@2026-11-16",
                  tone: "home",
                  title: "Plans · 3",
                  time: "",
                  label:
                    "3 plans on Mon 16 Nov: Long run, Planned; Vacuum, Postponed; Weekly reading, Done",
                  marks: [
                    { key: "run", state: "planned" },
                    { key: "vacuum", state: "postponed" },
                    { key: "reading", state: "done" },
                  ],
                  onOpen,
                }),
                ...lines(FALLBACK_MONTH_CAPACITY),
              ],
            }),
          ]),
        ]}
      />,
    );
    const folded = screen.getByRole("button", {
      name: /^3 plans on Mon 16 Nov/,
    });

    expect(folded).toHaveTextContent(/^Plans · 3$/);
    expect(
      [...folded.querySelectorAll("[data-state]")].map((mark) =>
        mark.getAttribute("data-state"),
      ),
    ).toEqual(["planned", "postponed", "done"]);
    expect(within(folded).queryByRole("img")).toBeNull();
    expect(folded.querySelector('[aria-hidden="true"]')).not.toBeNull();
    expect(folded.parentElement?.style.getPropertyValue("--month-slot")).toBe(
      "1",
    );
    expect(screen.getAllByRole("button", { name: /^Event / })).toHaveLength(
      FALLBACK_MONTH_CAPACITY - 2,
    );
    expect(
      screen.getByRole("button", {
        name: `${String(FALLBACK_MONTH_CAPACITY - 1)} more on Mon 16 Nov`,
      }),
    ).toBeInTheDocument();

    fireEvent.click(folded);
    expect(onOpen).toHaveBeenCalledWith(folded);
  });

  it("heads the columns with the weekdays and numbers the days", () => {
    render(<MonthGrid weekdays={WEEKDAYS} weeks={[week([cell()])]} />);

    expect(screen.getByText("Mon")).toBeInTheDocument();
    expect(screen.getByText("Sun")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Open Mon 16 Nov" }),
    ).toHaveTextContent("16");
  });

  it("shows timed events as lines with their time", () => {
    render(
      <MonthGrid
        weekdays={WEEKDAYS}
        weeks={[week([cell({ lines: [line()] })])]}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Dinner at Mum's, 19:00" }),
    ).toHaveTextContent("19:00Dinner at Mum's");
    expect(screen.queryByTestId("month-bars")).not.toBeInTheDocument();
  });

  it("draws an event of several days as one bar across its days", () => {
    render(
      <MonthGrid
        weekdays={WEEKDAYS}
        weeks={[week(sevenDays(), [monthBar({ column: 4, span: 3 })])]}
      />,
    );
    const bars = within(screen.getByTestId("month-bars")).getAllByRole(
      "button",
    );

    expect(bars).toHaveLength(1);
    expect(bars[0]).toHaveAccessibleName("Weekend in the Ardennes, all day");
    expect(bars[0]).toHaveTextContent("Weekend in the Ardennes");
    expect(bars[0]?.parentElement?.style.getPropertyValue("--bar-column")).toBe(
      "5",
    );
    expect(bars[0]?.parentElement?.style.getPropertyValue("--bar-span")).toBe(
      "3",
    );
    expect(bars[0]?.parentElement?.style.getPropertyValue("--bar-lane")).toBe(
      "1",
    );
  });

  it("cuts a bar at the week edge and continues it on the next row", () => {
    render(
      <MonthGrid
        weekdays={WEEKDAYS}
        weeks={[
          week(sevenDays(), [
            monthBar({ column: 5, span: 2, continuesAfter: true }),
          ]),
          {
            ...week(sevenDays(), [
              monthBar({ column: 0, span: 2, continuesBefore: true }),
            ]),
            key: "next",
          },
        ]}
      />,
    );
    const [first, second] = screen.getAllByRole("button", {
      name: "Weekend in the Ardennes, all day",
    });

    expect(first).toHaveAttribute("data-continues-after", "true");
    expect(first).toHaveAttribute("data-continues-before", "false");
    expect(second).toHaveAttribute("data-continues-before", "true");
    expect(second).toHaveAttribute("data-continues-after", "false");
    expect(screen.getAllByTestId("month-bars")).toHaveLength(2);
  });

  it("places the lines of a day under the bars that cross it", () => {
    render(
      <MonthGrid
        weekdays={WEEKDAYS}
        weeks={[
          week(sevenDays({ 0: [line()], 3: [line({ key: "late" })] }), [
            monthBar({ column: 0, span: 2 }),
          ]),
        ]}
      />,
    );
    const [underBar, alone] = screen
      .getAllByRole("button", { name: "Dinner at Mum's, 19:00" })
      .map((button) =>
        button.parentElement?.style.getPropertyValue("--month-slot"),
      );

    expect(underBar).toBe("2");
    expect(alone).toBe("1");
  });

  it("opens an event from its bar", () => {
    const onOpen = vi.fn();
    render(
      <MonthGrid
        weekdays={WEEKDAYS}
        weeks={[week(sevenDays(), [monthBar({ span: 3, onOpen })])]}
      />,
    );
    const bar = screen.getByRole("button", {
      name: "Weekend in the Ardennes, all day",
    });

    fireEvent.click(bar);

    expect(onOpen).toHaveBeenCalledWith(bar);
  });

  it("replaces the lines that do not fit with a count that opens the day", () => {
    const onOpenDay = vi.fn();
    render(
      <MonthGrid
        weekdays={WEEKDAYS}
        weeks={[week([cell({ lines: lines(5), onOpenDay })])]}
      />,
    );

    expect(screen.getAllByRole("button", { name: /^Event / })).toHaveLength(
      FALLBACK_MONTH_CAPACITY - 1,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "3 more on Mon 16 Nov" }),
    );

    expect(onOpenDay).toHaveBeenCalledOnce();
  });

  it("counts a bar that does not fit on a day among what is hidden there", () => {
    render(
      <MonthGrid
        weekdays={WEEKDAYS}
        weeks={[
          week(
            [cell()],
            [0, 1, 2, 3].map((lane) =>
              monthBar({
                key: `bar-${String(lane)}`,
                title: `Bar ${String(lane)}`,
                label: `Bar ${String(lane)}`,
                lane,
              }),
            ),
          ),
        ]}
      />,
    );

    expect(screen.getAllByRole("button", { name: /^Bar / })).toHaveLength(
      FALLBACK_MONTH_CAPACITY - 1,
    );
    expect(
      screen.getByRole("button", { name: "2 more on Mon 16 Nov" }),
    ).toBeInTheDocument();
  });

  it("opens an event from its line, and creates from the empty part of a day", () => {
    const onOpen = vi.fn();
    const onCreate = vi.fn();
    render(
      <MonthGrid
        weekdays={WEEKDAYS}
        weeks={[week([cell({ lines: [line({ onOpen })], onCreate })])]}
      />,
    );
    const dinner = screen.getByRole("button", {
      name: "Dinner at Mum's, 19:00",
    });

    fireEvent.click(dinner);
    fireEvent.click(
      screen.getByRole("button", { name: "New event on Mon 16 Nov" }),
    );

    expect(onOpen).toHaveBeenCalledWith(dinner);
    expect(onCreate).toHaveBeenCalledOnce();
  });

  it("marks today and the days outside the month", () => {
    render(
      <MonthGrid
        weekdays={WEEKDAYS}
        weeks={[
          week([
            cell({ today: true }),
            cell({
              key: "2026-12-01",
              dayNumber: "1",
              label: "Tue 1 Dec",
              outside: true,
            }),
          ]),
        ]}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Open Mon 16 Nov" }),
    ).toHaveAttribute("aria-current", "date");
    expect(
      screen.getByRole("button", { name: "Open Tue 1 Dec" }).parentElement,
    ).toHaveAttribute("data-outside", "true");
  });

  it("marks the cell of a holiday, also when compact", () => {
    const cells = [
      cell({ holiday: true }),
      cell({ key: "2026-11-17", dayNumber: "17", label: "Tue 17 Nov" }),
    ];
    const { rerender } = render(
      <MonthGrid weekdays={WEEKDAYS} weeks={[week(cells)]} />,
    );

    expect(
      screen.getByRole("button", { name: "Open Mon 16 Nov" }).parentElement,
    ).toHaveAttribute("data-holiday", "true");
    expect(
      screen.getByRole("button", { name: "Open Tue 17 Nov" }).parentElement,
    ).toHaveAttribute("data-holiday", "false");

    rerender(<MonthGrid weekdays={WEEKDAYS} weeks={[week(cells)]} compact />);

    expect(
      screen.getByRole("button", { name: "Mon 16 Nov, 0 events" }),
    ).toHaveAttribute("data-holiday", "true");
    expect(
      screen.getByRole("button", { name: "Tue 17 Nov, 0 events" }),
    ).toHaveAttribute("data-holiday", "false");
  });

  it("shows squares instead of lines and bars when compact, and opens the day", () => {
    const onOpenDay = vi.fn();
    render(
      <MonthGrid
        weekdays={WEEKDAYS}
        weeks={[week([cell({ lines: lines(4), onOpenDay })], [monthBar()])]}
        compact
      />,
    );
    const dayButton = screen.getByRole("button", {
      name: "Mon 16 Nov, 5 events",
    });

    expect(dayButton).toHaveTextContent("16+2");
    expect(screen.queryByText("Event 0")).not.toBeInTheDocument();
    expect(
      screen.queryByText("Weekend in the Ardennes"),
    ).not.toBeInTheDocument();
    expect(screen.queryByTestId("month-bars")).not.toBeInTheDocument();

    fireEvent.click(dayButton);

    expect(onOpenDay).toHaveBeenCalledOnce();
  });
});

describe("month capacity", () => {
  it("counts the lines a cell can hold under its day number", () => {
    expect(monthCapacity(154)).toBe(6);
    expect(monthCapacity(60)).toBe(1);
    expect(monthCapacity(20)).toBe(1);
  });

  it("falls back to three lines while the cell is not measured", () => {
    expect(monthCapacity(0)).toBe(FALLBACK_MONTH_CAPACITY);
  });
});

describe("monthWeekLayout", () => {
  function shown(layout: ReturnType<typeof monthWeekLayout>) {
    return layout.segments.map((segment) => [
      segment.bar.key,
      segment.column,
      segment.span,
      segment.continuesBefore,
      segment.continuesAfter,
    ]);
  }

  it("keeps a bar whole when it fits on each of its days", () => {
    const layout = monthWeekLayout(
      week(sevenDays(), [monthBar({ column: 4, span: 3 })]),
      3,
    );

    expect(shown(layout)).toEqual([["trip", 4, 3, false, false]]);
    expect(layout.days.map((day) => day.more)).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });

  it("keeps the flat edges of a bar cut at the week boundary", () => {
    const layout = monthWeekLayout(
      week(sevenDays(), [
        monthBar({ column: 5, span: 2, continuesAfter: true }),
        monthBar({
          key: "earlier",
          column: 0,
          span: 1,
          lane: 0,
          continuesBefore: true,
        }),
      ]),
      3,
    );

    expect(shown(layout)).toEqual([
      ["trip", 5, 2, false, true],
      ["earlier", 0, 1, true, false],
    ]);
  });

  it("puts the lines of a day in the slots the bars leave free", () => {
    const layout = monthWeekLayout(
      week(sevenDays({ 0: lines(2), 2: lines(1) }), [
        monthBar({ column: 0, span: 2, lane: 0 }),
        monthBar({ key: "second", column: 0, span: 1, lane: 2 }),
      ]),
      6,
    );

    expect(layout.days[0]?.lines.map((placed) => placed.slot)).toEqual([1, 3]);
    expect(layout.days[2]?.lines.map((placed) => placed.slot)).toEqual([0]);
  });

  it("shows everything when a day needs exactly the capacity", () => {
    const layout = monthWeekLayout(
      week(sevenDays({ 0: lines(2) }), [monthBar()]),
      3,
    );

    expect(layout.days[0]).toMatchObject({ more: 0 });
    expect(layout.days[0]?.lines).toHaveLength(2);
  });

  it("gives up the last slot to the count on a day that overflows", () => {
    const layout = monthWeekLayout(
      week(sevenDays({ 0: lines(3) }), [monthBar()]),
      3,
    );

    expect(layout.days[0]?.lines.map((placed) => placed.slot)).toEqual([1]);
    expect(layout.days[0]).toMatchObject({ more: 2, moreSlot: 2 });
    expect(shown(layout)).toEqual([["trip", 0, 1, false, false]]);
  });

  it("hides a bar only on the days where it does not fit, and counts it there", () => {
    const layout = monthWeekLayout(
      week(sevenDays({ 1: lines(2) }), [
        monthBar({ key: "a", column: 0, span: 3, lane: 0 }),
        monthBar({ key: "b", column: 0, span: 3, lane: 1 }),
        monthBar({ key: "c", column: 0, span: 3, lane: 2 }),
      ]),
      3,
    );

    expect(shown(layout)).toEqual([
      ["a", 0, 3, false, false],
      ["b", 0, 3, false, false],
      ["c", 0, 1, false, true],
      ["c", 2, 1, true, false],
    ]);
    expect(layout.days.map((day) => day.more)).toEqual([0, 3, 0, 0, 0, 0, 0]);
    expect(layout.days[1]?.lines).toEqual([]);
  });

  it("shows only the count when a day holds a single slot", () => {
    const layout = monthWeekLayout(week([cell({ lines: lines(2) })]), 1);

    expect(layout.days[0]).toMatchObject({ lines: [], more: 2, moreSlot: 0 });
  });

  it("lists the tones of a day, bars first, for the compact month", () => {
    const sample = week(sevenDays({ 1: [line({ tone: "drinks" })] }), [
      monthBar({ tone: "neutral", column: 0, span: 2 }),
    ]);

    expect(dayTones(sample, 0)).toEqual(["neutral"]);
    expect(dayTones(sample, 1)).toEqual(["neutral", "drinks"]);
    expect(dayTones(sample, 2)).toEqual([]);
  });
});

describe("EventDetailCard", () => {
  const ANCHOR = { top: 200, left: 400, right: 600 };

  function renderCard(onClose = vi.fn()) {
    render(
      <EventDetailCard
        anchor={ANCHOR}
        tone="activity"
        calendar="Runs"
        title="Run"
        lines={["Thu 12 Nov · 18:30–19:14", "8.2 km · 5:22 /km"]}
        onClose={onClose}
      />,
    );
    return onClose;
  }

  it("names the calendar, the title and each line", () => {
    renderCard();
    const card = screen.getByRole("dialog", { name: "Run" });

    expect(card).toHaveTextContent("Runs");
    expect(within(card).getByRole("heading", { name: "Run" })).toBeDefined();
    expect(card).toHaveTextContent("Thu 12 Nov · 18:30–19:14");
    expect(card).toHaveTextContent("8.2 km · 5:22 /km");
    expect(card).toHaveFocus();
  });

  it("shows the state of a plan with its mark, and its actions", () => {
    render(
      <EventDetailCard
        anchor={ANCHOR}
        tone="home"
        calendar="Plans"
        title="Vacuum"
        lines={["Wed 18 Nov · All day"]}
        state={{ mark: "postponed", label: "Postponed from Mon 16 Nov" }}
        actions={<button type="button">Done</button>}
        onClose={vi.fn()}
      />,
    );
    const card = screen.getByRole("dialog", { name: "Vacuum" });

    expect(card).toHaveAttribute("data-tone", "home");
    expect(card).toHaveTextContent("Postponed from Mon 16 Nov");
    expect(card.querySelector('[data-state="postponed"]')).not.toBeNull();
    expect(within(card).getByRole("button", { name: "Done" })).toBeDefined();
  });

  it("closes with its button, with Escape and with a press outside", () => {
    const onClose = renderCard();

    fireEvent.click(screen.getByRole("button", { name: "Close the details" }));
    fireEvent.keyDown(document, { key: "Escape" });
    fireEvent.pointerDown(document.body);

    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("stays open when pressed inside", () => {
    const onClose = renderCard();

    fireEvent.pointerDown(screen.getByRole("heading", { name: "Run" }));

    expect(onClose).not.toHaveBeenCalled();
  });

  it("sits beside its event, or before it when the window is too narrow", () => {
    expect(detailCardPosition(ANCHOR, 1920)).toEqual({ top: 200, left: 608 });
    expect(detailCardPosition(ANCHOR, 800)).toEqual({ top: 200, left: 104 });
    expect(detailCardPosition({ top: -40, left: 4, right: 500 }, 600)).toEqual({
      top: 8,
      left: 8,
    });
  });

  it("is a sheet at the bottom of a narrow screen", () => {
    setViewportWidth(NARROW_VIEWPORT_WIDTH);
    renderCard();
    const card = screen.getByRole("dialog", { name: "Run" });

    expect(card).toHaveAttribute("data-layout", "narrow");
    expect(card.style.top).toBe("");
  });
});
