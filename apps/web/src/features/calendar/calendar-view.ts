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
import {
  formatCalendarRange,
  formatFullMonthYear,
  formatLongDate,
} from "../../style";

export const CALENDAR_VIEWS = ["day", "workWeek", "week", "month"] as const;

export type CalendarView = (typeof CALENDAR_VIEWS)[number];

export interface ViewOption {
  readonly value: CalendarView;
  readonly label: string;
}

export const VIEW_OPTIONS: readonly ViewOption[] = [
  { value: "day", label: "Day" },
  { value: "workWeek", label: "Work week" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

export const DEFAULT_VIEW: CalendarView = "week";
export const NARROW_DEFAULT_VIEW: CalendarView = "day";

const NARROW_VIEWS: readonly CalendarView[] = ["day", "month"];
const DAYS_PER_WEEK = 7;
const WORK_DAYS = 5;

export interface ViewRange {
  readonly from: CalendarDateText;
  readonly to: CalendarDateText;
  readonly days: readonly CalendarDateText[];
}

export function viewOptions(narrow: boolean): readonly ViewOption[] {
  return narrow
    ? VIEW_OPTIONS.filter((option) => NARROW_VIEWS.includes(option.value))
    : VIEW_OPTIONS;
}

export function resolveView(
  requested: string | null,
  narrow: boolean,
): CalendarView {
  const known = CALENDAR_VIEWS.find((view) => view === requested);
  if (!narrow) {
    return known ?? DEFAULT_VIEW;
  }
  return known !== undefined && NARROW_VIEWS.includes(known)
    ? known
    : NARROW_DEFAULT_VIEW;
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
    case "day":
      return rangeOf([date]);
    case "workWeek":
      return rangeOf(daysFrom(weekStartOf(date), WORK_DAYS));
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
    case "day":
      return addDays(date, steps);
    case "workWeek":
    case "week":
      return addDays(date, steps * DAYS_PER_WEEK);
    case "month":
      return addMonths(date, steps);
  }
}

export function rangeLabel(view: CalendarView, date: CalendarDateText): string {
  if (view === "day") {
    return formatLongDate(toLocalDate(date));
  }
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
