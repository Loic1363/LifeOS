import {
  CALENDAR_DATE_PATTERN,
  type CalendarDateText,
} from "@lifeos/contracts";
import {
  addDays,
  addMonths,
  daysBetween,
  monthEndOf,
  monthStartOf,
  toLocalDate,
  weekStartOf,
} from "../../data";
import { formatCalendarRange, formatFullMonthYear } from "../../style";

export const CALENDAR_VIEWS = ["month", "week"] as const;

export type CalendarView = (typeof CALENDAR_VIEWS)[number];

export interface ViewOption {
  readonly value: CalendarView;
  readonly label: string;
}

export const VIEW_OPTIONS: readonly ViewOption[] = [
  { value: "month", label: "Month" },
  { value: "week", label: "Week" },
];

export const DEFAULT_VIEW: CalendarView = "month";
export const FORMER_WEEK_VIEWS: readonly string[] = ["day", "workWeek"];

const DAYS_PER_WEEK = 7;

export interface ViewRange {
  readonly from: CalendarDateText;
  readonly to: CalendarDateText;
  readonly days: readonly CalendarDateText[];
}

export function resolveView(requested: string | null): CalendarView {
  if (requested !== null && FORMER_WEEK_VIEWS.includes(requested)) {
    return "week";
  }
  return CALENDAR_VIEWS.find((view) => view === requested) ?? DEFAULT_VIEW;
}

export function resolveOpenDay(
  requested: string | null,
): CalendarDateText | null {
  if (requested === null || !CALENDAR_DATE_PATTERN.test(requested)) {
    return null;
  }
  return addDays(requested, 0) === requested ? requested : null;
}

export function resolveDate(
  requested: string | null,
  today: CalendarDateText,
): CalendarDateText {
  if (requested === null || !CALENDAR_DATE_PATTERN.test(requested)) {
    return today;
  }
  return addDays(requested, 0) === requested ? requested : today;
}

function daysFrom(
  from: CalendarDateText,
  count: number,
): readonly CalendarDateText[] {
  return Array.from({ length: count }, (_, index) => addDays(from, index));
}

function rangeOf(days: readonly CalendarDateText[]): ViewRange {
  const from = days[0];
  const to = days.at(-1);
  if (from === undefined || to === undefined) {
    throw new Error("A calendar view shows at least one day");
  }
  return { from, to, days };
}

export function viewRange(
  view: CalendarView,
  date: CalendarDateText,
): ViewRange {
  switch (view) {
    case "week":
      return rangeOf(daysFrom(weekStartOf(date), DAYS_PER_WEEK));
    case "month": {
      const from = weekStartOf(monthStartOf(date));
      const lastWeek = weekStartOf(monthEndOf(date));
      const count = daysBetween(from, lastWeek) + DAYS_PER_WEEK;
      return rangeOf(daysFrom(from, count));
    }
  }
}

export function shiftedDate(
  view: CalendarView,
  date: CalendarDateText,
  steps: number,
): CalendarDateText {
  switch (view) {
    case "week":
      return addDays(date, steps * DAYS_PER_WEEK);
    case "month":
      return addMonths(date, steps);
  }
}

export function rangeLabel(view: CalendarView, date: CalendarDateText): string {
  if (view === "month") {
    return formatFullMonthYear(toLocalDate(date));
  }
  const { from, to } = viewRange(view, date);
  return formatCalendarRange(toLocalDate(from), toLocalDate(to));
}

export function weeksOf(
  days: readonly CalendarDateText[],
): readonly (readonly CalendarDateText[])[] {
  const weeks: CalendarDateText[][] = [];
  for (let start = 0; start < days.length; start += DAYS_PER_WEEK) {
    weeks.push(days.slice(start, start + DAYS_PER_WEEK));
  }
  return weeks;
}
