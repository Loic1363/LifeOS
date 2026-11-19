import {
  type CalendarDate,
  addDays,
  calendarDateRange,
  compareCalendarDates,
  daysInMonth,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../../calendar/calendar-date.js";
import {
  DAYS_PER_WEEK,
  isoWeekOf,
  isoWeekStart,
} from "../../../calendar/iso-week.js";
import { volumeMlByType } from "../../../day/day-totals.js";
import { isAlcoholFree } from "../../../day/drink-statistics.js";
import { type Birthday, isBirthday } from "../../../profile/birthday.js";
import { type FamilyRule, NO_PARAMETERS, counted } from "../family-rule.js";
import type { AchievementHistory } from "../history.js";
import {
  BIRTHDAY,
  DAY_FILTER_RULES,
  type Parameters,
  dayFilterOf,
  monthDayOf,
  numberOf,
  textOf,
} from "../parameters.js";
import { countOf, longestStretchOfDays } from "../series.js";

const PERIODS = ["weekend", "week", "month"] as const;
const WEEKEND_FIRST_WEEKDAY_OFFSET = 4;
const WEEKEND_DAYS = 3;
const MILLILITRES_PER_LITRE = 1000;
const WATER_DEFAULT_LITRES = 2;
const FIRST_MONTH = 1;
const LAST_MONTH = 12;

interface Period {
  readonly from: CalendarDate;
  readonly to: CalendarDate;
}

function alcoholFreeDates(
  history: AchievementHistory,
): readonly CalendarDate[] {
  return history.days.filter(isAlcoholFree).map((day) => day.date);
}

function weekPartsFrom(
  dates: readonly CalendarDate[],
  offset: number,
  length: number,
): readonly Period[] {
  const starts = new Map<string, CalendarDate>();
  for (const date of dates) {
    const start = isoWeekStart(isoWeekOf(date));
    starts.set(formatCalendarDate(start), start);
  }
  return [...starts.values()].map((start) => ({
    from: addDays(start, offset),
    to: addDays(start, offset + length - 1),
  }));
}

function monthsOf(
  dates: readonly CalendarDate[],
  onlyMonth: number | null,
): readonly Period[] {
  const months = new Map<string, Period>();
  for (const { year, month } of dates) {
    if (onlyMonth === null || month === onlyMonth) {
      months.set(`${String(year)}-${String(month)}`, {
        from: unsafeCalendarDate(year, month, 1),
        to: unsafeCalendarDate(year, month, daysInMonth(year, month)),
      });
    }
  }
  return [...months.values()];
}

type DayOfTheYear = (date: CalendarDate) => boolean;

function dayAroundOf(
  parameters: Parameters,
  birthday: Birthday | null,
): DayOfTheYear | null {
  if (textOf(parameters, "around") === BIRTHDAY) {
    return birthday === null ? null : (date) => isBirthday(date, birthday);
  }
  const around = monthDayOf(parameters, "around");
  return around === null
    ? null
    : (date) => date.month === around.month && date.day === around.day;
}

function holds(period: Period, isTheDay: DayOfTheYear): boolean {
  return calendarDateRange(period.from, period.to).some(isTheDay);
}

function periodsOf(
  dates: readonly CalendarDate[],
  parameters: Parameters,
  birthday: Birthday | null,
): readonly Period[] {
  switch (textOf(parameters, "period")) {
    case "month":
      return monthsOf(dates, numberOf(parameters, "month"));
    case "week": {
      const weeks = weekPartsFrom(dates, 0, DAYS_PER_WEEK);
      if (!("around" in parameters)) {
        return weeks;
      }
      const isTheDay = dayAroundOf(parameters, birthday);
      return isTheDay === null
        ? []
        : weeks.filter((week) => holds(week, isTheDay));
    }
    default:
      return weekPartsFrom(dates, WEEKEND_FIRST_WEEKDAY_OFFSET, WEEKEND_DAYS);
  }
}

export const alcoholFreeDays: FamilyRule = {
  parameters: DAY_FILTER_RULES,
  unit: () => counted("day"),
  series: (history, parameters) =>
    countOf(alcoholFreeDates(history).filter(dayFilterOf(parameters))),
};

export const alcoholFreeDaysInARow: FamilyRule = {
  parameters: NO_PARAMETERS,
  unit: () => counted("day in a row", "days in a row"),
  series: (history) => longestStretchOfDays(alcoholFreeDates(history)),
};

export const alcoholFreePeriods: FamilyRule = {
  parameters: {
    period: { kind: "choice", options: PERIODS },
    month: { kind: "number", minimum: FIRST_MONTH, maximum: LAST_MONTH },
    around: { kind: "monthDay", mayBeMissing: true, mayBeBirthday: true },
  },
  unit: (parameters) => counted(textOf(parameters, "period") ?? "weekend"),
  series: (history, parameters) => {
    const dates = alcoholFreeDates(history);
    const free = new Set(dates.map(formatCalendarDate));
    return countOf(
      periodsOf(dates, parameters, history.birthday)
        .filter(
          (period) =>
            compareCalendarDates(period.to, history.today) <= 0 &&
            calendarDateRange(period.from, period.to).every((date) =>
              free.has(formatCalendarDate(date)),
            ),
        )
        .map((period) => period.to),
    );
  },
};

export const waterDays: FamilyRule = {
  parameters: { minLitres: { kind: "number", minimum: 0.1 } },
  unit: () => counted("day"),
  series: (history, parameters) => {
    const minMl =
      (numberOf(parameters, "minLitres") ?? WATER_DEFAULT_LITRES) *
      MILLILITRES_PER_LITRE;
    return countOf(
      history.days
        .filter((day) => volumeMlByType(day.drinks).water >= minMl)
        .map((day) => day.date),
    );
  },
};
