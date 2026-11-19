import type { CalendarDate } from "../../calendar/calendar-date.js";
import { isoWeekday } from "../../calendar/iso-week.js";
import { belgianHolidays } from "../../calendars/belgian-holidays.js";

export type ParameterValue =
  number | string | boolean | null | readonly string[];

export type Parameters = Readonly<Record<string, ParameterValue>>;

export type ParameterRule =
  | {
      readonly kind: "number";
      readonly minimum: number;
      readonly maximum?: number;
    }
  | { readonly kind: "choice"; readonly options: readonly string[] }
  | { readonly kind: "choices"; readonly options: readonly string[] }
  | {
      readonly kind: "monthDay";
      readonly mayBeMissing: boolean;
      readonly mayBeBirthday?: boolean;
    }
  | { readonly kind: "flag" };

export type ParameterRules = Readonly<Record<string, ParameterRule>>;

export interface MonthDay {
  readonly month: number;
  readonly day: number;
}

export const WEEKDAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

export const ANY_HOLIDAY = "any";
export const BIRTHDAY = "birthday";

const HOLIDAY_REFERENCE_YEAR = 2026;
const MONTH_DAY_TEXT = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const DAYS_IN_MONTH_AT_MOST = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const HOLIDAY_KEYS: readonly string[] = belgianHolidays(
  HOLIDAY_REFERENCE_YEAR,
).map((holiday) => holiday.key);

export const DAY_FILTER_RULES: ParameterRules = {
  holiday: { kind: "choice", options: [ANY_HOLIDAY, ...HOLIDAY_KEYS] },
  monthDay: { kind: "monthDay", mayBeMissing: false },
  untilMonthDay: { kind: "monthDay", mayBeMissing: false },
  weekday: { kind: "choice", options: WEEKDAYS },
  dayOfMonth: { kind: "number", minimum: 1, maximum: 31 },
};

export function parseMonthDay(text: string): MonthDay | null {
  const match = MONTH_DAY_TEXT.exec(text);
  if (match === null) {
    return null;
  }
  const month = Number(match[1]);
  const day = Number(match[2]);
  return day <= (DAYS_IN_MONTH_AT_MOST[month - 1] ?? 0) ? { month, day } : null;
}

function isListOfChoices(options: readonly string[], value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    new Set(value).size === value.length &&
    value.every(
      (choice) => typeof choice === "string" && options.includes(choice),
    )
  );
}

function monthDayFault(
  rule: Extract<ParameterRule, { kind: "monthDay" }>,
  value: unknown,
): string | null {
  const mayBeBirthday = rule.mayBeBirthday === true;
  if (
    (value === null && rule.mayBeMissing) ||
    (value === BIRTHDAY && mayBeBirthday) ||
    (typeof value === "string" && parseMonthDay(value) !== null)
  ) {
    return null;
  }
  const alternatives = [
    ...(mayBeBirthday ? [`"${BIRTHDAY}"`] : []),
    ...(rule.mayBeMissing ? ["null"] : []),
  ];
  const last = alternatives.pop();
  return last === undefined
    ? "must be a day of the year as MM-DD"
    : `must be a day of the year as ${["MM-DD", ...alternatives].join(", ")}, or ${last}`;
}

export function parameterFault(
  rule: ParameterRule,
  value: unknown,
): string | null {
  switch (rule.kind) {
    case "number":
      return typeof value === "number" &&
        Number.isFinite(value) &&
        value >= rule.minimum &&
        (rule.maximum === undefined || value <= rule.maximum)
        ? null
        : rule.maximum === undefined
          ? `must be a number of ${String(rule.minimum)} or more`
          : `must be a number from ${String(rule.minimum)} to ${String(rule.maximum)}`;
    case "choice":
      return typeof value === "string" && rule.options.includes(value)
        ? null
        : `must be one of ${rule.options.join(", ")}`;
    case "choices":
      return isListOfChoices(rule.options, value)
        ? null
        : `must be a list of one or more of ${rule.options.join(", ")}, each once`;
    case "monthDay":
      return monthDayFault(rule, value);
    case "flag":
      return typeof value === "boolean" ? null : "must be true or false";
  }
}

export function numberOf(parameters: Parameters, name: string): number | null {
  const value = parameters[name];
  return typeof value === "number" ? value : null;
}

export function textOf(parameters: Parameters, name: string): string | null {
  const value = parameters[name];
  return typeof value === "string" ? value : null;
}

export function textsOf(
  parameters: Parameters,
  name: string,
): readonly string[] | null {
  const value = parameters[name];
  return typeof value === "object" && value !== null ? value : null;
}

export function flagOf(parameters: Parameters, name: string): boolean {
  return parameters[name] === true;
}

export function monthDayOf(
  parameters: Parameters,
  name: string,
): MonthDay | null {
  const text = textOf(parameters, name);
  return text === null ? null : parseMonthDay(text);
}

function monthDayNumber({ month, day }: MonthDay): number {
  return month * 100 + day;
}

function isHoliday(date: CalendarDate, key: string): boolean {
  return belgianHolidays(date.year).some(
    (holiday) =>
      (key === ANY_HOLIDAY || holiday.key === key) &&
      holiday.date.month === date.month &&
      holiday.date.day === date.day,
  );
}

function isWithinMonthDays(
  date: CalendarDate,
  from: MonthDay,
  until: MonthDay | null,
): boolean {
  const day = monthDayNumber(date);
  const first = monthDayNumber(from);
  const last = until === null ? first : monthDayNumber(until);
  return first <= last
    ? day >= first && day <= last
    : day >= first || day <= last;
}

export function dayFilterOf(
  parameters: Parameters,
): (date: CalendarDate) => boolean {
  const holiday = textOf(parameters, "holiday");
  const from = monthDayOf(parameters, "monthDay");
  const until = monthDayOf(parameters, "untilMonthDay");
  const weekday = textOf(parameters, "weekday");
  const weekdayNumber =
    weekday === null
      ? null
      : WEEKDAYS.findIndex((name) => name === weekday) + 1;
  const dayOfMonth = numberOf(parameters, "dayOfMonth");
  return (date) =>
    (holiday === null || isHoliday(date, holiday)) &&
    (from === null || isWithinMonthDays(date, from, until)) &&
    (weekdayNumber === null || isoWeekday(date) === weekdayNumber) &&
    (dayOfMonth === null || date.day === dayOfMonth);
}
