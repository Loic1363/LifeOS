import { describe, expect, it } from "vitest";
import { addDays, unsafeCalendarDate } from "../calendar/calendar-date.js";
import { formatIsoWeek } from "../calendar/iso-week.js";
import {
  RUNNING_DISTANCE,
  SLEEP_DURATION,
  SLEEP_SCORE,
  STEPS,
  STRESS,
} from "./chart-metrics.js";
import {
  dailyHistory,
  fromFirstActivePeriod,
  seriesOf,
  weeklyHistory,
  weeklyHistorySpan,
} from "./metric-series.js";

const TODAY = unsafeCalendarDate(2026, 11, 16);
const YESTERDAY = addDays(TODAY, -1);

describe("history", () => {
  it("reads 365 days ending today", () => {
    expect(dailyHistory(TODAY)).toEqual({
      from: unsafeCalendarDate(2025, 11, 17),
      to: TODAY,
    });
  });

  it("reads 52 ISO weeks ending with the current one", () => {
    const weeks = weeklyHistory(TODAY).map(formatIsoWeek);

    expect(weeks).toHaveLength(52);
    expect(weeks.at(0)).toBe("2025-W48");
    expect(weeks.at(-1)).toBe("2026-W47");
    expect(weeklyHistorySpan(TODAY)).toEqual({
      from: unsafeCalendarDate(2025, 11, 24),
      to: TODAY,
    });
  });
});

describe("seriesOf", () => {
  it("orders the values by date and shows them as they are", () => {
    const series = seriesOf(
      SLEEP_SCORE,
      [
        { date: TODAY, value: 79 },
        { date: YESTERDAY, value: 61 },
      ],
      TODAY,
    );

    expect(series).toEqual([
      { date: YESTERDAY, value: 61, shown: 61, inProgress: false },
      { date: TODAY, value: 79, shown: 79, inProgress: false },
    ]);
  });

  it("keeps a shown value apart from the compared one", () => {
    expect(
      seriesOf(
        SLEEP_DURATION,
        [{ date: TODAY, value: 32400, shown: 36000 }],
        TODAY,
      ),
    ).toEqual([{ date: TODAY, value: 32400, shown: 36000, inProgress: false }]);
  });

  it("leaves out what lies after today", () => {
    expect(
      seriesOf(SLEEP_SCORE, [{ date: addDays(TODAY, 1), value: 80 }], TODAY),
    ).toEqual([]);
  });

  it("marks today in progress for a value that grows during the day", () => {
    const series = seriesOf(
      STEPS,
      [
        { date: YESTERDAY, value: 9000 },
        { date: TODAY, value: 300 },
      ],
      TODAY,
    );

    expect(series.map((point) => point.inProgress)).toEqual([false, true]);
  });

  it("marks the current week in progress for a weekly total", () => {
    const series = seriesOf(
      RUNNING_DISTANCE,
      [
        { date: unsafeCalendarDate(2026, 11, 9), value: 20000 },
        { date: TODAY, value: 0 },
      ],
      unsafeCalendarDate(2026, 11, 19),
    );

    expect(series.map((point) => point.inProgress)).toEqual([false, true]);
  });

  it("leaves today out for an average that is still moving", () => {
    expect(
      seriesOf(
        STRESS,
        [
          { date: YESTERDAY, value: 31 },
          { date: TODAY, value: 12 },
        ],
        TODAY,
      ),
    ).toEqual([{ date: YESTERDAY, value: 31, shown: 31, inProgress: false }]);
  });
});

describe("fromFirstActivePeriod", () => {
  it("starts at the first period with something and keeps later zeros", () => {
    const values = [0, 0, 8000, 0, 5000].map((value, index) => ({
      date: addDays(TODAY, (index - 4) * 7),
      value,
    }));

    expect(fromFirstActivePeriod(values).map((each) => each.value)).toEqual([
      8000, 0, 5000,
    ]);
  });

  it("is empty when nothing ever happened", () => {
    expect(fromFirstActivePeriod([{ date: TODAY, value: 0 }])).toEqual([]);
  });
});
