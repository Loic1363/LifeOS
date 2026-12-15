import { describe, expect, it } from "vitest";
import { TUESDAY_15_DECEMBER } from "../../../test/statistics-series.js";
import { addDays } from "../calendar/calendar-date.js";
import { weekAverages, weekdayAverages } from "./averages.js";
import { periodEndingOn } from "./statistics-period.js";

const SUNDAY_13_DECEMBER = addDays(TUESDAY_15_DECEMBER, -2);

describe("weekAverages", () => {
  it("averages each day with the six before it", () => {
    expect(weekAverages([1, 2, 3, 4, 5, 6, 7, 15]).slice(-2)).toEqual([4, 6]);
  });

  it("needs four values among the seven days", () => {
    expect(weekAverages([1, 2, 3, 6])).toEqual([null, null, null, 3]);
    expect(weekAverages([4, null, null, null, 4, 4, 4]).at(-1)).toBe(4);
    expect(weekAverages([null, null, null, null, 4, 4, 4]).at(-1)).toBeNull();
  });
});

describe("weekdayAverages", () => {
  const threeWeeks = periodEndingOn(SUNDAY_13_DECEMBER, 21);

  it("gives Monday to Sunday the mean of their days and the number of days", () => {
    const values = Array.from({ length: 21 }, (_, day) => day);

    expect(weekdayAverages(threeWeeks, values)).toEqual(
      [7, 8, 9, 10, 11, 12, 13].map((average) => ({ average, days: 3 })),
    );
  });

  it("gives no average under three days, but says how many there are", () => {
    const values = Array.from({ length: 21 }, (_, day) =>
      day === 0 ? null : 10,
    );
    const [monday, tuesday] = weekdayAverages(threeWeeks, values);

    expect(monday).toEqual({ average: null, days: 2 });
    expect(tuesday).toEqual({ average: 10, days: 3 });
  });

  it("places the weekdays whatever the last day is", () => {
    const values = Array.from({ length: 28 }, (_, day) =>
      day % 7 === 6 ? 5 : 0,
    );

    expect(
      weekdayAverages(periodEndingOn(TUESDAY_15_DECEMBER, 28), values).map(
        (weekday) => weekday.average,
      ),
    ).toEqual([0, 5, 0, 0, 0, 0, 0]);
  });

  it("is empty without any value", () => {
    expect(weekdayAverages(threeWeeks, [])).toEqual(
      Array.from({ length: 7 }, () => ({ average: null, days: 0 })),
    );
  });
});
