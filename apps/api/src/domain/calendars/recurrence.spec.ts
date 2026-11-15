import { describe, expect, it } from "vitest";
import {
  type CalendarDate,
  formatCalendarDate,
  parseCalendarDate,
} from "../calendar/calendar-date.js";
import { addMonthsKeepingDay } from "./month-arithmetic.js";
import {
  type Recurrence,
  type RecurrenceFrequency,
  createRecurrence,
  recurrenceDate,
  recurrenceDatesBetween,
} from "./recurrence.js";

function day(text: string): CalendarDate {
  const parsed = parseCalendarDate(text);
  if (!parsed.ok) {
    throw new Error(`${text} is not a date`);
  }
  return parsed.value;
}

function every(
  interval: number,
  frequency: RecurrenceFrequency,
  until: string | null = null,
): Recurrence {
  return { frequency, interval, until: until === null ? null : day(until) };
}

function datesBetween(
  start: string,
  recurrence: Recurrence | null,
  from: string,
  to: string,
): readonly string[] {
  return recurrenceDatesBetween(day(start), recurrence, day(from), day(to)).map(
    formatCalendarDate,
  );
}

describe("addMonthsKeepingDay", () => {
  it("keeps the day of the month when the month has it", () => {
    expect(formatCalendarDate(addMonthsKeepingDay(day("2026-01-15"), 1))).toBe(
      "2026-02-15",
    );
    expect(formatCalendarDate(addMonthsKeepingDay(day("2026-11-30"), 2))).toBe(
      "2027-01-30",
    );
  });

  it("falls on the last day of a month that lacks the day", () => {
    expect(formatCalendarDate(addMonthsKeepingDay(day("2026-01-31"), 1))).toBe(
      "2026-02-28",
    );
    expect(formatCalendarDate(addMonthsKeepingDay(day("2026-03-31"), 1))).toBe(
      "2026-04-30",
    );
    expect(formatCalendarDate(addMonthsKeepingDay(day("2024-02-29"), 12))).toBe(
      "2025-02-28",
    );
  });
});

describe("recurrenceDatesBetween", () => {
  it("gives the single date of an event that does not repeat", () => {
    expect(
      datesBetween("2026-11-16", null, "2026-11-16", "2026-11-16"),
    ).toEqual(["2026-11-16"]);
    expect(
      datesBetween("2026-11-16", null, "2026-11-17", "2026-11-30"),
    ).toEqual([]);
    expect(
      datesBetween("2026-11-16", null, "2026-11-01", "2026-11-15"),
    ).toEqual([]);
  });

  it("repeats every day and every N days", () => {
    expect(
      datesBetween("2026-11-01", every(1, "daily"), "2026-11-01", "2026-11-04"),
    ).toEqual(["2026-11-01", "2026-11-02", "2026-11-03", "2026-11-04"]);
    expect(
      datesBetween("2026-11-01", every(3, "daily"), "2026-11-01", "2026-11-12"),
    ).toEqual(["2026-11-01", "2026-11-04", "2026-11-07", "2026-11-10"]);
  });

  it("repeats every week and every N weeks on the weekday of the start", () => {
    expect(
      datesBetween(
        "2026-11-02",
        every(1, "weekly"),
        "2026-11-01",
        "2026-11-30",
      ),
    ).toEqual([
      "2026-11-02",
      "2026-11-09",
      "2026-11-16",
      "2026-11-23",
      "2026-11-30",
    ]);
    expect(
      datesBetween(
        "2026-11-02",
        every(2, "weekly"),
        "2026-11-01",
        "2026-12-15",
      ),
    ).toEqual(["2026-11-02", "2026-11-16", "2026-11-30", "2026-12-14"]);
  });

  it("repeats monthly on the 31st, on the last day of shorter months", () => {
    expect(
      datesBetween(
        "2026-01-31",
        every(1, "monthly"),
        "2026-01-01",
        "2026-07-31",
      ),
    ).toEqual([
      "2026-01-31",
      "2026-02-28",
      "2026-03-31",
      "2026-04-30",
      "2026-05-31",
      "2026-06-30",
      "2026-07-31",
    ]);
    expect(
      datesBetween(
        "2023-12-31",
        every(1, "monthly"),
        "2024-02-01",
        "2024-03-31",
      ),
    ).toEqual(["2024-02-29", "2024-03-31"]);
  });

  it("repeats every N months without drifting from the start day", () => {
    expect(
      datesBetween(
        "2026-01-31",
        every(2, "monthly"),
        "2026-01-01",
        "2026-12-31",
      ),
    ).toEqual([
      "2026-01-31",
      "2026-03-31",
      "2026-05-31",
      "2026-07-31",
      "2026-09-30",
      "2026-11-30",
    ]);
    expect(
      datesBetween(
        "2026-01-30",
        every(1, "monthly"),
        "2026-02-01",
        "2026-04-30",
      ),
    ).toEqual(["2026-02-28", "2026-03-30", "2026-04-30"]);
  });

  it("repeats yearly on 29 February, on 28 February in common years", () => {
    expect(
      datesBetween(
        "2024-02-29",
        every(1, "yearly"),
        "2024-01-01",
        "2028-12-31",
      ),
    ).toEqual([
      "2024-02-29",
      "2025-02-28",
      "2026-02-28",
      "2027-02-28",
      "2028-02-29",
    ]);
  });

  it("repeats every N years", () => {
    expect(
      datesBetween(
        "2024-02-29",
        every(4, "yearly"),
        "2024-01-01",
        "2033-01-01",
      ),
    ).toEqual(["2024-02-29", "2028-02-29", "2032-02-29"]);
    expect(
      datesBetween(
        "1990-05-17",
        every(1, "yearly"),
        "2026-01-01",
        "2026-12-31",
      ),
    ).toEqual(["2026-05-17"]);
  });

  it("stops on the until date, which is included", () => {
    expect(
      datesBetween(
        "2026-11-02",
        every(1, "weekly", "2026-11-16"),
        "2026-11-01",
        "2026-12-31",
      ),
    ).toEqual(["2026-11-02", "2026-11-09", "2026-11-16"]);
    expect(
      datesBetween(
        "2026-11-02",
        every(1, "weekly", "2026-11-15"),
        "2026-11-01",
        "2026-12-31",
      ),
    ).toEqual(["2026-11-02", "2026-11-09"]);
    expect(
      datesBetween(
        "2026-11-02",
        every(1, "daily", "2026-11-05"),
        "2026-11-06",
        "2026-11-30",
      ),
    ).toEqual([]);
  });

  it("starts in the middle of a long series without walking through it", () => {
    expect(
      datesBetween("1900-01-01", every(1, "daily"), "2026-11-09", "2026-11-15"),
    ).toHaveLength(7);
    expect(
      datesBetween(
        "2020-01-06",
        every(1, "weekly"),
        "2026-11-09",
        "2026-11-15",
      ),
    ).toEqual(["2026-11-09"]);
    expect(
      datesBetween(
        "2000-01-31",
        every(1, "monthly"),
        "2026-11-01",
        "2026-12-31",
      ),
    ).toEqual(["2026-11-30", "2026-12-31"]);
  });

  it("gives nothing before the start of the series", () => {
    expect(
      datesBetween("2026-11-16", every(1, "daily"), "2026-11-01", "2026-11-15"),
    ).toEqual([]);
    expect(
      datesBetween(
        "2026-11-16",
        every(1, "yearly"),
        "2020-01-01",
        "2026-11-15",
      ),
    ).toEqual([]);
  });

  it("reaches the last supported year without failing", () => {
    expect(
      datesBetween(
        "9999-11-30",
        every(1, "monthly"),
        "9999-12-01",
        "9999-12-31",
      ),
    ).toEqual(["9999-12-30"]);
    expect(
      datesBetween(
        "9998-06-15",
        every(1, "yearly"),
        "9999-01-01",
        "9999-12-31",
      ),
    ).toEqual(["9999-06-15"]);
  });
});

describe("recurrenceDate", () => {
  it("gives the date of the nth occurrence", () => {
    expect(
      formatCalendarDate(
        recurrenceDate(day("2026-01-31"), every(1, "monthly"), 3),
      ),
    ).toBe("2026-04-30");
    expect(
      formatCalendarDate(
        recurrenceDate(day("2026-11-02"), every(2, "weekly"), 2),
      ),
    ).toBe("2026-11-30");
  });
});

describe("createRecurrence", () => {
  const START = day("2026-11-16");

  it("accepts each frequency with an interval and an optional until date", () => {
    expect(
      createRecurrence(
        { frequency: "weekly", interval: 2, until: "2027-06-30" },
        START,
      ),
    ).toEqual({ ok: true, value: every(2, "weekly", "2027-06-30") });
    expect(
      createRecurrence(
        { frequency: "yearly", interval: 1, until: null },
        START,
      ),
    ).toEqual({ ok: true, value: every(1, "yearly") });
  });

  it("accepts an until date on the start date itself", () => {
    expect(
      createRecurrence(
        { frequency: "daily", interval: 1, until: "2026-11-16" },
        START,
      ).ok,
    ).toBe(true);
  });

  it("refuses an unknown frequency, a wrong interval and an until date before the start", () => {
    const result = createRecurrence(
      { frequency: "hourly", interval: 0, until: "2026-11-15" },
      START,
      ["recurrence"],
    );

    expect(result.ok ? [] : result.issues).toEqual([
      {
        path: ["recurrence", "frequency"],
        message: "must be daily, weekly, monthly or yearly",
      },
      {
        path: ["recurrence", "interval"],
        message: "must be a whole number between 1 and 99",
      },
      {
        path: ["recurrence", "until"],
        message: "must not be before the start date",
      },
    ]);
  });

  it.each([100, 1.5, Number.NaN])("refuses the interval %s", (interval) => {
    expect(
      createRecurrence({ frequency: "daily", interval, until: null }, START).ok,
    ).toBe(false);
  });

  it("refuses an until date that does not exist", () => {
    const result = createRecurrence(
      { frequency: "daily", interval: 1, until: "2026-02-30" },
      START,
    );

    expect(result.ok ? [] : result.issues.map((issue) => issue.path)).toEqual([
      ["until"],
    ]);
  });
});
