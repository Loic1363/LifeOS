import {
  type CalendarDate,
  addDays,
  calendarDatesEqual,
  compareCalendarDates,
} from "../calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  type IsoWeek,
  isoWeekOf,
  isoWeekStart,
  isoWeeksEqual,
} from "../calendar/iso-week.js";
import { HISTORY_DAYS, HISTORY_WEEKS } from "./insight-thresholds.js";
import type { Metric } from "./metric.js";
import type { Series } from "./series.js";

export interface DatedValue {
  readonly date: CalendarDate;
  readonly value: number;
  readonly shown?: number;
}

export interface HistorySpan {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

export function dailyHistory(today: CalendarDate): HistorySpan {
  return { from: addDays(today, 1 - HISTORY_DAYS), to: today };
}

export function weeklyHistory(today: CalendarDate): readonly IsoWeek[] {
  const currentMonday = isoWeekStart(isoWeekOf(today));
  return Array.from({ length: HISTORY_WEEKS }, (_, index) =>
    isoWeekOf(
      addDays(currentMonday, (index - HISTORY_WEEKS + 1) * DAYS_PER_WEEK),
    ),
  );
}

export function weeklyHistorySpan(today: CalendarDate): HistorySpan {
  const [first] = weeklyHistory(today);
  return {
    from: first === undefined ? today : isoWeekStart(first),
    to: today,
  };
}

function holdsToday(
  metric: Metric,
  date: CalendarDate,
  today: CalendarDate,
): boolean {
  return metric.period === "week"
    ? isoWeeksEqual(isoWeekOf(date), isoWeekOf(today))
    : calendarDatesEqual(date, today);
}

export function seriesOf(
  metric: Metric,
  values: readonly DatedValue[],
  today: CalendarDate,
): Series {
  return [...values]
    .filter((each) => compareCalendarDates(each.date, today) <= 0)
    .sort((left, right) => compareCalendarDates(left.date, right.date))
    .flatMap((each) => {
      const running = holdsToday(metric, each.date, today);
      return running && metric.growth === "running"
        ? []
        : [
            {
              date: each.date,
              value: each.value,
              shown: each.shown ?? each.value,
              inProgress: running && metric.growth === "accumulating",
            },
          ];
    });
}

export function fromFirstActivePeriod(
  values: readonly DatedValue[],
): readonly DatedValue[] {
  const first = values.findIndex((each) => each.value > 0);
  return first < 0 ? [] : values.slice(first);
}
