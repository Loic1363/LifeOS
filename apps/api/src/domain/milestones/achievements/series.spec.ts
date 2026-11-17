import { describe, expect, it } from "vitest";
import {
  type CalendarDate,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../calendar/calendar-date.js";
import {
  type BestSoFarSeries,
  bestGroupTotal,
  bestValue,
  countOf,
  firstReached,
  longestSequence,
  longestStretchOfDays,
  runningBest,
  runningTotal,
} from "./series.js";

function november(day: number): CalendarDate {
  return unsafeCalendarDate(2026, 11, day);
}

function pairs(
  series: BestSoFarSeries,
): readonly (readonly [string, number])[] {
  return series.map(
    (point) => [formatCalendarDate(point.date), point.value] as const,
  );
}

describe("runningTotal", () => {
  it("adds the amounts in date order and keeps the days the total grows", () => {
    expect(
      pairs(
        runningTotal([
          { date: november(3), amount: 5.2 },
          { date: november(1), amount: 10 },
          { date: november(2), amount: 0 },
          { date: november(3), amount: 0.1 },
        ]),
      ),
    ).toEqual([
      ["2026-11-01", 10],
      ["2026-11-03", 15.2],
      ["2026-11-03", 15.3],
    ]);
  });

  it("counts dates", () => {
    expect(pairs(countOf([november(2), november(1), november(2)]))).toEqual([
      ["2026-11-01", 1],
      ["2026-11-02", 2],
      ["2026-11-02", 3],
    ]);
  });
});

describe("runningBest", () => {
  it("keeps the days a new best is set", () => {
    expect(
      pairs(
        runningBest([
          { date: november(1), amount: 5 },
          { date: november(2), amount: 4 },
          { date: november(3), amount: 8 },
          { date: november(4), amount: 8 },
          { date: november(5), amount: -1 },
        ]),
      ),
    ).toEqual([
      ["2026-11-01", 5],
      ["2026-11-03", 8],
    ]);
  });
});

describe("bestGroupTotal", () => {
  it("is the best total of one group so far", () => {
    expect(
      pairs(
        bestGroupTotal([
          { date: november(1), group: "week 1", amount: 2 },
          { date: november(2), group: "week 1", amount: 1 },
          { date: november(8), group: "week 2", amount: 2 },
          { date: november(9), group: "week 2", amount: 2 },
        ]),
      ),
    ).toEqual([
      ["2026-11-01", 2],
      ["2026-11-02", 3],
      ["2026-11-09", 4],
    ]);
  });
});

describe("longestStretchOfDays", () => {
  it("is the longest run of consecutive days so far, a day counting once", () => {
    expect(
      pairs(
        longestStretchOfDays([
          november(1),
          november(2),
          november(2),
          november(4),
          november(5),
          november(6),
          november(8),
        ]),
      ),
    ).toEqual([
      ["2026-11-01", 1],
      ["2026-11-02", 2],
      ["2026-11-06", 3],
    ]);
  });
});

describe("longestSequence", () => {
  it("is the longest run of kept items so far", () => {
    expect(
      pairs(
        longestSequence([
          { date: november(1), kept: true },
          { date: november(8), kept: true },
          { date: november(15), kept: false },
          { date: november(22), kept: true },
          { date: november(29), kept: true },
          { date: november(30), kept: true },
        ]),
      ),
    ).toEqual([
      ["2026-11-01", 1],
      ["2026-11-08", 2],
      ["2026-11-30", 3],
    ]);
  });
});

describe("reading a series", () => {
  const series = runningTotal([
    { date: november(1), amount: 10 },
    { date: november(5), amount: 15 },
  ]);

  it("gives the first day a threshold was met", () => {
    expect(firstReached(series, 10)?.day).toBe(1);
    expect(firstReached(series, 10.5)?.day).toBe(5);
    expect(firstReached(series, 26)).toBeNull();
  });

  it("gives the best value, 0 without any", () => {
    expect(bestValue(series)).toBe(25);
    expect(bestValue([])).toBe(0);
  });
});
