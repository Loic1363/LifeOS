import { type CalendarDate, addDays } from "../calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  type IsoWeek,
  formatIsoWeek,
  isoWeekOf,
} from "../calendar/iso-week.js";
import type { WeekFact } from "./fact.js";
import {
  WEEK_MINIMUM_VALUES,
  WEEK_RECORD_MINIMUM_WEEKS,
} from "./insight-thresholds.js";
import { type Direction, type Metric, toneOf } from "./metric.js";
import { recordSpan } from "./record-rule.js";
import {
  type Series,
  type SeriesPoint,
  averageOf,
  settledPoints,
} from "./series.js";

export interface WeekMean {
  readonly week: IsoWeek;
  readonly mean: number;
  readonly lastPoint: SeriesPoint;
}

const DIRECTIONS: readonly Direction[] = ["high", "low"];

export function weekMeans(series: Series): readonly WeekMean[] {
  const pointsByWeek = new Map<string, SeriesPoint[]>();
  for (const point of settledPoints(series)) {
    const key = formatIsoWeek(isoWeekOf(point.date));
    pointsByWeek.set(key, [...(pointsByWeek.get(key) ?? []), point]);
  }
  return [...pointsByWeek.values()].flatMap((points) => {
    const lastPoint = points.at(-1);
    const mean = averageOf(points.map((point) => point.value));
    return lastPoint === undefined ||
      mean === null ||
      points.length < WEEK_MINIMUM_VALUES
      ? []
      : [{ week: isoWeekOf(lastPoint.date), mean, lastPoint }];
  });
}

function indexOfWeek(weeks: readonly WeekMean[], date: CalendarDate): number {
  const wanted = formatIsoWeek(isoWeekOf(date));
  return weeks.findIndex((each) => formatIsoWeek(each.week) === wanted);
}

function subjectIndex(weeks: readonly WeekMean[], today: CalendarDate): number {
  const current = indexOfWeek(weeks, today);
  return current >= 0
    ? current
    : indexOfWeek(weeks, addDays(today, -DAYS_PER_WEEK));
}

export function weekFacts(
  series: Series,
  metric: Metric,
  today: CalendarDate,
): readonly WeekFact[] {
  if (metric.period === "week") {
    return [];
  }
  const weeks = weekMeans(series);
  const index = subjectIndex(weeks, today);
  const subject = weeks[index];
  if (subject === undefined) {
    return [];
  }
  const means = weeks.slice(0, index + 1).map((each) => each.mean);
  return DIRECTIONS.flatMap((direction) => {
    const span = recordSpan(means, direction);
    return span < WEEK_RECORD_MINIMUM_WEEKS
      ? []
      : [
          {
            rule: "week" as const,
            point: subject.lastPoint,
            tone: toneOf(metric.polarity, direction),
            direction,
            weeks: span,
          },
        ];
  });
}
