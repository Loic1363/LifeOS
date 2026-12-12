import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultScale } from "../../style";
import calendarStyles from "./calendar.module.css?raw";
import type {
  CalendarDay,
  DayEntry,
  MonthWeek,
  PeriodEntry,
} from "./calendar-types";
import { FALLBACK_LINES, linesThatFit, shownLines } from "./day-capacity";
import { DayEntryLine, PeriodChip } from "./DayEntryLine";
import { COMPACT_MARKS, MonthGrid, countLabel } from "./MonthGrid";
import { WeekList } from "./WeekList";

const { calendarMetricsPx, spacingUnitPx } = defaultScale;

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const PERIODS_HEADING = "On any day";
const EMPTY_DAY = "Nothing";

function ruleOf(selector: string): string {
  const start = calendarStyles.indexOf(`${selector} {`);
  if (start === -1) {
    throw new Error(`No rule for ${selector}`);
  }
  return calendarStyles.slice(start, calendarStyles.indexOf("}", start));
}

function cellHeightFor(lines: number): number {
  return (
    calendarMetricsPx.monthDay +
    2 * spacingUnitPx +
    lines * calendarMetricsPx.monthLine
  );
}

function entry(overrides: Partial<DayEntry> = {}): DayEntry {
  return {
    key: "dinner",
    tone: "sleep",
    title: "Dinner at Mum's",
    time: "",
    label: "Dinner at Mum's, My calendar",
    ...overrides,
  };
}

function routine(
  title: string,
  state: NonNullable<DayEntry["state"]> = "planned",
  overrides: Partial<DayEntry> = {},
): DayEntry {
  return entry({
    key: title,
    tone: "home",
    title,
    state,
    label: `${title}, Routines, ${state}`,
    ...overrides,
  });
}

function entries(count: number): readonly DayEntry[] {
  return Array.from({ length: count }, (_, index) =>
    entry({
      key: `entry-${String(index)}`,
      title: `Entry ${String(index)}`,
      label: `Entry ${String(index)}`,
    }),
  );
}

function period(overrides: Partial<PeriodEntry> = {}): PeriodEntry {
  return {
    key: "stretching",
    tone: "neutral",
    title: "Stretching",
    progress: "1/3",
    standing: "open",
    label: "Stretching, 1 of 3 times, this week",
    onOpen: vi.fn(),
    ...overrides,
  };
}

function periods(count: number): readonly PeriodEntry[] {
  return Array.from({ length: count }, (_, index) =>
    period({
      key: `period-${String(index)}`,
      title: `Routine ${String(index)}`,
      label: `Routine ${String(index)}`,
    }),
  );
}

function day(overrides: Partial<CalendarDay> = {}): CalendarDay {
  return {
    key: "2026-11-16",
    dayNumber: "16",
    heading: "Mon 16",
    label: "Mon 16 Nov",
    outside: false,
    today: false,
    selected: false,
    holiday: false,
    weight: null,
    entries: [],
    onOpen: vi.fn(),
    ...overrides,
  };
}

function sevenDays(
  changes: Record<number, Partial<CalendarDay>> = {},
  first = 16,
): readonly CalendarDay[] {
  return WEEKDAYS.map((weekday, column) =>
    day({
      key: `2026-11-${String(first + column)}`,
      dayNumber: String(first + column),
      heading: `${weekday} ${String(first + column)}`,
      label: `${weekday} ${String(first + column)} Nov`,
      ...changes[column],
    }),
  );
}

function week(
  days: readonly CalendarDay[],
  weekPeriods: readonly PeriodEntry[] = [],
): MonthWeek {
  const first = days[0]?.key ?? "week";
  return {
    key: first,
    label: `week of ${days[0]?.label ?? ""}`,
    days,
    periods: weekPeriods,
  };
}

function renderMonth(
  weeks: readonly MonthWeek[],
  compact = false,
): ReturnType<typeof render> {
  return render(
    <MonthGrid
      weekdays={WEEKDAYS}
      weeks={weeks}
      periodsHeading={PERIODS_HEADING}
      compact={compact}
    />,
  );
}

function renderWeek(
  days: readonly CalendarDay[],
  weekPeriods: readonly PeriodEntry[] = [],
  compact = false,
): ReturnType<typeof render> {
  return render(
    <WeekList
      days={days}
      periods={weekPeriods}
      periodsHeading={PERIODS_HEADING}
      emptyDay={EMPTY_DAY}
      compact={compact}
    />,
  );
}

function cellOf(name: string): HTMLElement {
  const cell = screen.getByRole("button", { name }).parentElement;
  if (cell === null) {
    throw new Error(`No cell around ${name}`);
  }
  return cell;
}

function namesIn(container: HTMLElement): readonly (string | null)[] {
  return within(container)
    .queryAllByRole("listitem")
    .map((item) => item.textContent);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("DayEntryLine", () => {
  it("writes the title after the square of its area, with no time and no mark when it has none", () => {
    render(
      <ul>
        <DayEntryLine entry={entry()} />
      </ul>,
    );
    const line = screen.getByRole("listitem", {
      name: "Dinner at Mum's, My calendar",
    });

    expect(line).toHaveTextContent(/^Dinner at Mum's$/);
    expect(line.firstElementChild).toHaveAttribute("data-area", "sleep");
    expect(line.firstElementChild).toHaveAttribute("aria-hidden", "true");
    expect(line.children).toHaveLength(2);
    expect(line).not.toHaveAttribute("data-state");
    expect(line).toHaveAttribute("data-density", "tight");
  });

  it("puts the time first, before the title", () => {
    render(
      <ul>
        <DayEntryLine entry={entry({ time: "19:00" })} />
      </ul>,
    );

    expect(screen.getByRole("listitem")).toHaveTextContent(
      /^19:00Dinner at Mum's$/,
    );
  });

  it.each(["planned", "done", "declined", "postponed", "missed"] as const)(
    "gives a %s routine the mark of its state, between its square and its name",
    (state) => {
      render(
        <ul>
          <DayEntryLine entry={routine("Vacuum", state, { time: "18:30" })} />
        </ul>,
      );
      const line = screen.getByRole("listitem");
      const [square, mark, time, title] = [...line.children];

      expect(line).toHaveAttribute("data-state", state);
      expect(square).toHaveAttribute("data-area", "home");
      expect(mark).toHaveAttribute("data-state", state);
      expect(mark).toHaveAttribute("aria-hidden", "true");
      expect(time).toHaveTextContent("18:30");
      expect(title).toHaveTextContent("Vacuum");
      expect(within(line).queryByRole("img")).toBeNull();
    },
  );

  it("is tight in a month cell and roomy in a week column", () => {
    render(
      <ul>
        <DayEntryLine entry={entry()} density="roomy" />
      </ul>,
    );

    expect(screen.getByRole("listitem")).toHaveAttribute(
      "data-density",
      "roomy",
    );
    expect(ruleOf(".entry")).toContain("height: var(--calendar-month-line)");
    expect(ruleOf('.entry[data-density="roomy"]')).toContain(
      "min-height: var(--calendar-week-line)",
    );
  });

  it("strikes a declined routine through, dims a done one and writes a missed one as a problem", () => {
    expect(ruleOf('.entry[data-state="declined"] .entryTitle')).toContain(
      "line-through",
    );
    expect(ruleOf('.entry[data-state="done"] .entryTitle')).toContain(
      "var(--color-text-secondary)",
    );
    expect(ruleOf('.entry[data-state="missed"] .entryTitle')).toContain(
      "var(--color-status-problem-text)",
    );
  });

  it("cuts a long title with an ellipsis instead of wrapping it", () => {
    expect(ruleOf(".entryTitle")).toContain("text-overflow: ellipsis");
    expect(ruleOf(".entryTitle")).toContain("white-space: nowrap");
  });
});

describe("PeriodChip", () => {
  it("names the routine and its progress, in the tone of its category", () => {
    render(
      <ul>
        <PeriodChip period={period({ tone: "activity" })} />
      </ul>,
    );
    const chip = screen.getByRole("button", {
      name: "Stretching, 1 of 3 times, this week",
    });

    expect(chip).toHaveTextContent(/^Stretching1\/3$/);
    expect(chip).toHaveAttribute("data-tone", "activity");
    expect(chip.firstElementChild).toHaveAttribute("data-area", "activity");
    expect(chip.closest("li")).not.toBeNull();
  });

  it("opens the day to act on when pressed", () => {
    const onOpen = vi.fn();
    render(
      <ul>
        <PeriodChip period={period({ onOpen })} />
      </ul>,
    );

    fireEvent.click(screen.getByRole("button"));

    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it.each(["open", "done", "declined", "missed"] as const)(
    "carries the %s standing of its period",
    (standing) => {
      render(
        <ul>
          <PeriodChip period={period({ standing })} />
        </ul>,
      );

      expect(screen.getByRole("button")).toHaveAttribute(
        "data-standing",
        standing,
      );
    },
  );

  it("writes the progress of a reached period as fine and of a missed one as a problem", () => {
    expect(ruleOf('.period[data-standing="done"] .periodProgress')).toContain(
      "var(--color-status-ok-text)",
    );
    expect(ruleOf('.period[data-standing="missed"] .periodProgress')).toContain(
      "var(--color-status-problem-text)",
    );
  });
});

describe("the lines of a day", () => {
  it("counts the lines a cell holds under its day number", () => {
    expect(linesThatFit(cellHeightFor(6))).toBe(6);
    expect(linesThatFit(cellHeightFor(6) + 1)).toBe(6);
    expect(linesThatFit(cellHeightFor(6) - 1)).toBe(5);
    expect(linesThatFit(cellHeightFor(1))).toBe(1);
  });

  it("keeps one line in a cell too low for any", () => {
    expect(linesThatFit(calendarMetricsPx.monthLine)).toBe(1);
    expect(linesThatFit(1)).toBe(1);
  });

  it("falls back to three lines while the cell is not measured", () => {
    expect(FALLBACK_LINES).toBe(3);
    expect(linesThatFit(0)).toBe(FALLBACK_LINES);
    expect(linesThatFit(-1)).toBe(FALLBACK_LINES);
  });

  it("follows the metrics of the theme it is given", () => {
    const roomy = {
      spacingUnitPx,
      calendarMetricsPx: {
        ...calendarMetricsPx,
        monthLine: 2 * calendarMetricsPx.monthLine,
      },
    };

    expect(linesThatFit(cellHeightFor(6), roomy)).toBe(3);
  });

  it("shows everything that fits", () => {
    expect(shownLines(0, 3)).toEqual({ shown: 0, more: 0 });
    expect(shownLines(2, 3)).toEqual({ shown: 2, more: 0 });
    expect(shownLines(3, 3)).toEqual({ shown: 3, more: 0 });
  });

  it("gives one line to the count when the entries do not fit", () => {
    expect(shownLines(4, 3)).toEqual({ shown: 2, more: 2 });
    expect(shownLines(10, 3)).toEqual({ shown: 2, more: 8 });
    expect(shownLines(7, 6)).toEqual({ shown: 5, more: 2 });
  });

  it("shows only the count in a cell of a single line", () => {
    expect(shownLines(2, 1)).toEqual({ shown: 0, more: 2 });
    expect(shownLines(2, 0)).toEqual({ shown: 0, more: 2 });
  });
});

describe("countLabel", () => {
  it("names a day with the number of its items", () => {
    expect(countLabel(day())).toBe("Mon 16 Nov, 0 items");
    expect(countLabel(day({ entries: entries(1) }))).toBe("Mon 16 Nov, 1 item");
    expect(countLabel(day({ entries: entries(12) }))).toBe(
      "Mon 16 Nov, 12 items",
    );
  });
});

describe("MonthGrid", () => {
  it("heads the columns with the weekdays and numbers the days", () => {
    renderMonth([week(sevenDays())]);

    for (const weekday of WEEKDAYS) {
      expect(screen.getByText(weekday)).toBeInTheDocument();
    }
    expect(cellOf("Mon 16 Nov, 0 items")).toHaveTextContent(/^16$/);
    expect(cellOf("Sun 22 Nov, 0 items")).toHaveTextContent(/^22$/);
    expect(screen.getAllByRole("button")).toHaveLength(7);
  });

  it("lays one week per row, seven days each", () => {
    renderMonth([week(sevenDays()), week(sevenDays({}, 23))]);
    const rows = [...screen.getByTestId("month-weeks").children];

    expect(rows.map((row) => row.querySelectorAll("button").length)).toEqual([
      7, 7,
    ]);
    expect(screen.getByTestId("month-weeks").parentElement).toHaveAttribute(
      "data-compact",
      "false",
    );
  });

  it("covers each day with one button named by its date and its number of items, which opens the day", () => {
    const onOpen = vi.fn();
    const other = vi.fn();
    renderMonth([
      week(
        sevenDays({
          0: { entries: entries(2), onOpen },
          1: { entries: entries(1), onOpen: other },
        }),
      ),
    ]);

    fireEvent.click(
      screen.getByRole("button", { name: "Mon 16 Nov, 2 items" }),
    );

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(other).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "Tue 17 Nov, 1 item" }),
    ).toBeInTheDocument();
    expect(
      within(cellOf("Mon 16 Nov, 2 items")).getAllByRole("button"),
    ).toHaveLength(1);
    expect(ruleOf(".cellTarget")).toContain("inset: 0");
  });

  it("writes every entry of a day by its name, as a list, in the order given", () => {
    renderMonth([
      week(
        sevenDays({
          0: {
            entries: [
              routine("Vacuum", "done"),
              routine("Water the plants"),
              entry({ time: "19:00", label: "Dinner at Mum's, 19:00" }),
            ],
          },
        }),
      ),
    ]);
    const cell = cellOf("Mon 16 Nov, 3 items");

    expect(within(cell).getByRole("list")).toBeInTheDocument();
    expect(namesIn(cell)).toEqual([
      "Vacuum",
      "Water the plants",
      "19:00Dinner at Mum's",
    ]);
    expect(
      within(cell).getByRole("listitem", { name: "Vacuum, Routines, done" }),
    ).toHaveAttribute("data-state", "done");
    expect(
      within(cell).getByRole("listitem", { name: "Dinner at Mum's, 19:00" }),
    ).not.toHaveAttribute("data-state");
    expect(screen.queryByTestId("more")).toBeNull();
  });

  it("shows every entry of a day that holds exactly what fits", () => {
    renderMonth([week(sevenDays({ 0: { entries: entries(FALLBACK_LINES) } }))]);
    const cell = cellOf(`Mon 16 Nov, ${String(FALLBACK_LINES)} items`);

    expect(namesIn(cell)).toEqual(["Entry 0", "Entry 1", "Entry 2"]);
    expect(within(cell).queryByTestId("more")).toBeNull();
  });

  it("gives its last line to +N when the entries of a day do not fit", () => {
    renderMonth([
      week(
        sevenDays({ 0: { entries: entries(5) }, 1: { entries: entries(4) } }),
      ),
    ]);
    const monday = cellOf("Mon 16 Nov, 5 items");
    const tuesday = cellOf("Tue 17 Nov, 4 items");

    expect(namesIn(monday)).toEqual(["Entry 0", "Entry 1", "+3"]);
    expect(within(monday).getByTestId("more")).toHaveTextContent(/^\+3$/);
    expect(namesIn(tuesday)).toEqual(["Entry 0", "Entry 1", "+2"]);
    expect(screen.getAllByTestId("more")).toHaveLength(2);
  });

  it("shows as many lines as the measured height of a week holds", () => {
    vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(
      2 * cellHeightFor(6),
    );
    renderMonth([
      week(
        sevenDays({ 0: { entries: entries(6) }, 1: { entries: entries(7) } }),
      ),
      week(sevenDays({}, 23)),
    ]);

    expect(namesIn(cellOf("Mon 16 Nov, 6 items"))).toHaveLength(6);
    expect(
      within(cellOf("Mon 16 Nov, 6 items")).queryByTestId("more"),
    ).toBeNull();
    expect(namesIn(cellOf("Tue 17 Nov, 7 items"))).toEqual([
      "Entry 0",
      "Entry 1",
      "Entry 2",
      "Entry 3",
      "Entry 4",
      "+2",
    ]);
  });

  it("writes the weight of a day beside its number, and nothing on a day without one", () => {
    renderMonth([week(sevenDays({ 0: { weight: "81.4 kg" } }))]);

    expect(cellOf("Mon 16 Nov, 0 items")).toHaveTextContent(/^81\.4 kg16$/);
    expect(cellOf("Tue 17 Nov, 0 items")).toHaveTextContent(/^17$/);
  });

  it("marks today, and no other day", () => {
    renderMonth([week(sevenDays({ 2: { today: true } }))]);

    expect(
      screen.getByRole("button", { name: "Wed 18 Nov, 0 items" }),
    ).toHaveAttribute("aria-current", "date");
    expect(cellOf("Wed 18 Nov, 0 items")).toHaveAttribute("data-today", "true");
    expect(
      screen.getByRole("button", { name: "Tue 17 Nov, 0 items" }),
    ).not.toHaveAttribute("aria-current");
    expect(document.querySelectorAll('[data-today="true"]')).toHaveLength(1);
    expect(ruleOf('.cell[data-today="true"] .dayNumber')).toContain(
      "background: var(--color-action-primary)",
    );
  });

  it("marks the days outside the month and hatches them", () => {
    renderMonth([week(sevenDays({ 6: { outside: true } }))]);

    expect(cellOf("Sun 22 Nov, 0 items")).toHaveAttribute(
      "data-outside",
      "true",
    );
    expect(cellOf("Sat 21 Nov, 0 items")).toHaveAttribute(
      "data-outside",
      "false",
    );
    expect(ruleOf('.cell[data-outside="true"]')).toContain(
      "background: var(--surface-hatched)",
    );
  });

  it("marks the cell of a holiday with the holiday tint, also when compact", () => {
    const weeks = [week(sevenDays({ 0: { holiday: true } }))];
    const { rerender } = renderMonth(weeks);

    expect(cellOf("Mon 16 Nov, 0 items")).toHaveAttribute(
      "data-holiday",
      "true",
    );
    expect(cellOf("Tue 17 Nov, 0 items")).toHaveAttribute(
      "data-holiday",
      "false",
    );
    expect(calendarStyles).toContain(
      '.cell[data-holiday="true"],\n.column[data-holiday="true"] {\n  background: var(--color-calendar-holiday);',
    );

    rerender(
      <MonthGrid
        weekdays={WEEKDAYS}
        weeks={weeks}
        periodsHeading={PERIODS_HEADING}
        compact
      />,
    );

    expect(
      screen.getByRole("button", { name: "Mon 16 Nov, 0 items" }),
    ).toHaveAttribute("data-holiday", "true");
    expect(
      screen.getByRole("button", { name: "Tue 17 Nov, 0 items" }),
    ).toHaveAttribute("data-holiday", "false");
  });

  it("has no rail while no week has a routine to do on any day", () => {
    renderMonth([week(sevenDays())]);

    expect(screen.queryByText(PERIODS_HEADING)).toBeNull();
    expect(screen.getByTestId("month-weeks").parentElement).toHaveAttribute(
      "data-railed",
      "false",
    );
    expect(screen.queryAllByRole("list", { name: /^On any day/ })).toEqual([]);
  });

  it("lists the routines to do on any day in a rail beside each week, as soon as one week has any", () => {
    const onOpen = vi.fn();
    renderMonth([
      week(sevenDays(), [
        period({ onOpen }),
        period({
          key: "reading",
          title: "Reading",
          progress: "40 %",
          label: "Reading, 40 of 100 pages",
        }),
      ]),
      week(sevenDays({}, 23)),
    ]);
    const first = screen.getByRole("list", {
      name: "On any day, week of Mon 16 Nov",
    });
    const second = screen.getByRole("list", {
      name: "On any day, week of Mon 23 Nov",
    });

    expect(screen.getByText(PERIODS_HEADING)).toBeInTheDocument();
    expect(screen.getByTestId("month-weeks").parentElement).toHaveAttribute(
      "data-railed",
      "true",
    );
    expect(namesIn(first)).toEqual(["Stretching1/3", "Reading40 %"]);
    expect(namesIn(second)).toEqual([]);
    expect(
      [...screen.getByTestId("month-weeks").children].map(
        (row) => row.children.length,
      ),
    ).toEqual([8, 8]);

    fireEvent.click(
      within(first).getByRole("button", {
        name: "Stretching, 1 of 3 times, this week",
      }),
    );

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(ruleOf('.month[data-railed="true"] .week')).toContain(
      "var(--calendar-week-rail)",
    );
  });

  it("holds one line more in the rail than in a day, and counts what does not fit", () => {
    renderMonth([
      week(sevenDays(), periods(FALLBACK_LINES + 1)),
      week(sevenDays({}, 23), periods(FALLBACK_LINES + 2)),
    ]);

    expect(
      namesIn(
        screen.getByRole("list", { name: "On any day, week of Mon 16 Nov" }),
      ),
    ).toHaveLength(FALLBACK_LINES + 1);
    expect(
      namesIn(
        screen.getByRole("list", { name: "On any day, week of Mon 23 Nov" }),
      ).at(-1),
    ).toBe("+2");
    expect(
      within(
        screen.getByRole("list", { name: "On any day, week of Mon 23 Nov" }),
      ).getAllByRole("button"),
    ).toHaveLength(FALLBACK_LINES);
  });
});

describe("MonthGrid, compact", () => {
  it("makes each day one button that opens it, with its number and no name of an entry", () => {
    const onOpen = vi.fn();
    renderMonth(
      [
        week(
          sevenDays({
            0: {
              entries: [routine("Vacuum"), entry({ time: "19:00" })],
              onOpen,
            },
          }),
        ),
      ],
      true,
    );
    const monday = screen.getByRole("button", { name: "Mon 16 Nov, 2 items" });

    expect(monday).toHaveTextContent(/^16$/);
    expect(monday).toHaveAttribute("data-compact", "true");
    expect(screen.queryByText("Vacuum")).toBeNull();
    expect(screen.queryByRole("listitem")).toBeNull();
    expect(screen.getAllByRole("button")).toHaveLength(7);
    expect(screen.getByTestId("month-weeks").parentElement).toHaveAttribute(
      "data-compact",
      "true",
    );

    fireEvent.click(monday);

    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("draws one mark per entry: the square of its area, or a dot with the state of a routine", () => {
    renderMonth(
      [
        week(
          sevenDays({
            0: {
              entries: [
                routine("Vacuum", "done"),
                routine("Clean", "missed", { tone: "gym" }),
                entry({ tone: "social" }),
              ],
            },
          }),
        ),
      ],
      true,
    );
    const marks = screen
      .getByRole("button", { name: "Mon 16 Nov, 3 items" })
      .querySelector('[aria-hidden="true"]');

    expect(
      [...(marks?.children ?? [])].map((mark) => [
        mark.getAttribute("data-tone"),
        mark.getAttribute("data-state"),
        mark.getAttribute("data-area"),
      ]),
    ).toEqual([
      ["home", "done", null],
      ["gym", "missed", null],
      [null, null, "social"],
    ]);
    expect(ruleOf('.dot[data-state="done"]')).toContain(
      "background: var(--tone-accent)",
    );
    expect(ruleOf('.dot[data-state="missed"]')).toContain(
      "var(--color-status-problem-text)",
    );
    expect(ruleOf(".dot")).toContain("width: var(--calendar-day-mark)");
  });

  it("draws four marks at most and counts the rest", () => {
    renderMonth(
      [
        week(
          sevenDays({
            0: { entries: entries(COMPACT_MARKS) },
            1: { entries: entries(COMPACT_MARKS + 3) },
          }),
        ),
      ],
      true,
    );
    const exact = screen.getByRole("button", { name: "Mon 16 Nov, 4 items" });
    const over = screen.getByRole("button", { name: "Tue 17 Nov, 7 items" });

    expect(COMPACT_MARKS).toBe(4);
    expect(exact.querySelectorAll("[data-area]")).toHaveLength(4);
    expect(exact).toHaveTextContent(/^16$/);
    expect(over.querySelectorAll("[data-area]")).toHaveLength(4);
    expect(over).toHaveTextContent(/^17\+3$/);
  });

  it("presses the chosen day, and no other", () => {
    renderMonth([week(sevenDays({ 3: { selected: true } }))], true);

    expect(
      screen.getByRole("button", { name: "Thu 19 Nov, 0 items" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen
        .getAllByRole("button")
        .filter((button) => button.getAttribute("aria-pressed") === "true"),
    ).toHaveLength(1);
    expect(ruleOf('.cell[data-compact="true"][aria-pressed="true"]')).toContain(
      "background: var(--color-surface-hover)",
    );
  });

  it("marks today and the days outside the month on the button itself", () => {
    renderMonth(
      [week(sevenDays({ 2: { today: true }, 6: { outside: true } }))],
      true,
    );

    expect(
      screen.getByRole("button", { name: "Wed 18 Nov, 0 items" }),
    ).toHaveAttribute("aria-current", "date");
    expect(
      screen.getByRole("button", { name: "Wed 18 Nov, 0 items" }),
    ).toHaveAttribute("data-today", "true");
    expect(
      screen.getByRole("button", { name: "Sun 22 Nov, 0 items" }),
    ).toHaveAttribute("data-outside", "true");
  });

  it("has no rail, even with routines to do on any day", () => {
    renderMonth([week(sevenDays(), [period()])], true);

    expect(screen.queryByText(PERIODS_HEADING)).toBeNull();
    expect(screen.queryByText("Stretching")).toBeNull();
    expect(screen.getByTestId("month-weeks").parentElement).toHaveAttribute(
      "data-railed",
      "false",
    );
    expect(ruleOf('.cell[data-compact="true"]')).toContain(
      "min-height: var(--calendar-month-compact-row)",
    );
  });
});

describe("WeekList", () => {
  function columnOf(name: string): HTMLElement {
    return cellOf(name);
  }

  it("shows seven day columns, each headed by its day", () => {
    renderWeek(sevenDays());
    const columns = [...screen.getByTestId("week-columns").children];

    expect(columns).toHaveLength(7);
    expect(columns.map((column) => column.firstElementChild?.tagName)).toEqual(
      Array.from({ length: 7 }, () => "BUTTON"),
    );
    expect(screen.getByText("Mon 16")).toBeInTheDocument();
    expect(screen.getByText("Sun 22")).toBeInTheDocument();
  });

  it("writes every entry of a day by its name, as a roomy list, whatever their number", () => {
    renderWeek(
      sevenDays({
        0: {
          entries: [
            routine("Vacuum", "done"),
            routine("Water the plants"),
            entry({ time: "19:00", label: "Dinner at Mum's, 19:00" }),
            ...entries(9),
          ],
        },
      }),
    );
    const monday = columnOf("Mon 16 Nov, 12 items");
    const lines = within(monday).getAllByRole("listitem");

    expect(within(monday).getByRole("list")).toBeInTheDocument();
    expect(lines).toHaveLength(12);
    expect(lines.slice(0, 3).map((line) => line.textContent)).toEqual([
      "Vacuum",
      "Water the plants",
      "19:00Dinner at Mum's",
    ]);
    expect(
      lines.every((line) => line.getAttribute("data-density") === "roomy"),
    ).toBe(true);
    expect(lines[0]).toHaveAttribute("data-state", "done");
    expect(screen.queryByTestId("more")).toBeNull();
  });

  it("says Nothing on a day without an entry, and only there", () => {
    renderWeek(sevenDays({ 0: { entries: entries(1) } }));

    expect(screen.getAllByText(EMPTY_DAY)).toHaveLength(6);
    expect(
      within(columnOf("Mon 16 Nov, 1 item")).queryByText(EMPTY_DAY),
    ).toBeNull();
    expect(
      within(columnOf("Tue 17 Nov, 0 items")).queryByRole("list"),
    ).toBeNull();
  });

  it("covers each day with one button named by its date and its number of items, which opens the day", () => {
    const onOpen = vi.fn();
    renderWeek(sevenDays({ 4: { entries: entries(2), onOpen } }));

    fireEvent.click(
      screen.getByRole("button", { name: "Fri 20 Nov, 2 items" }),
    );

    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole("button")).toHaveLength(7);
  });

  it("marks today and the column of a holiday", () => {
    renderWeek(sevenDays({ 2: { today: true }, 3: { holiday: true } }));

    expect(
      screen.getByRole("button", { name: "Wed 18 Nov, 0 items" }),
    ).toHaveAttribute("aria-current", "date");
    expect(columnOf("Wed 18 Nov, 0 items")).toHaveAttribute(
      "data-today",
      "true",
    );
    expect(columnOf("Thu 19 Nov, 0 items")).toHaveAttribute(
      "data-holiday",
      "true",
    );
    expect(columnOf("Wed 18 Nov, 0 items")).toHaveAttribute(
      "data-holiday",
      "false",
    );
    expect(document.querySelectorAll('[aria-current="date"]')).toHaveLength(1);
    expect(ruleOf('.column[data-today="true"] .columnDay')).toContain(
      "background: var(--color-action-primary)",
    );
  });

  it("writes the weight of a day in its heading", () => {
    renderWeek(sevenDays({ 1: { weight: "81.4 kg" } }));

    expect(columnOf("Tue 17 Nov, 0 items")).toHaveTextContent(
      /^Tue 1781\.4 kgNothing$/,
    );
    expect(columnOf("Wed 18 Nov, 0 items")).toHaveTextContent(
      /^Wed 18Nothing$/,
    );
  });

  it("lists the routines to do on any day in a strip above the days", () => {
    const onOpen = vi.fn();
    renderWeek(sevenDays(), [
      period({ onOpen }),
      period({
        key: "reading",
        tone: "learning",
        title: "Reading",
        progress: "40 %",
        standing: "done",
        label: "Reading, 40 of 100 pages",
      }),
    ]);
    const strip = screen.getByRole("region", { name: PERIODS_HEADING });

    expect(
      within(strip).getByRole("heading", { level: 2, name: PERIODS_HEADING }),
    ).toBeInTheDocument();
    expect(namesIn(strip)).toEqual(["Stretching1/3", "Reading40 %"]);
    expect(
      strip.compareDocumentPosition(screen.getByTestId("week-columns")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).not.toBe(0);

    fireEvent.click(
      within(strip).getByRole("button", {
        name: "Stretching, 1 of 3 times, this week",
      }),
    );

    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("has no strip without a routine to do on any day", () => {
    renderWeek(sevenDays());

    expect(screen.queryByRole("region", { name: PERIODS_HEADING })).toBeNull();
    expect(screen.queryByText(PERIODS_HEADING)).toBeNull();
  });

  it("stacks its days in one column when compact, with the same content", () => {
    renderWeek(sevenDays({ 0: { entries: entries(2) } }), [period()], true);

    expect(screen.getByTestId("week-columns").parentElement).toHaveAttribute(
      "data-compact",
      "true",
    );
    expect(namesIn(columnOf("Mon 16 Nov, 2 items"))).toEqual([
      "Entry 0",
      "Entry 1",
    ]);
    expect(
      screen.getByRole("region", { name: PERIODS_HEADING }),
    ).toBeInTheDocument();
    expect(ruleOf('.weekView[data-compact="true"] .columns')).toContain(
      "grid-template-columns: minmax(0, 1fr)",
    );
    expect(ruleOf(".columns")).toContain(
      "grid-template-columns: repeat(7, minmax(0, 1fr))",
    );
  });

  it("is flagged as not compact by default", () => {
    renderWeek(sevenDays());

    expect(screen.getByTestId("week-columns").parentElement).toHaveAttribute(
      "data-compact",
      "false",
    );
  });
});
