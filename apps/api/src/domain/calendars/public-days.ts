import {
  type CalendarDate,
  compareCalendarDates,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import { type Holiday, belgianHolidays } from "./belgian-holidays.js";

export const HOLIDAY_COUNTRIES = ["BE"] as const;

export type HolidayCountry = (typeof HOLIDAY_COUNTRIES)[number];

export const DEFAULT_HOLIDAY_COUNTRY: HolidayCountry = "BE";

export type PublicDayKind = "holiday" | "eve";

export interface PublicDay {
  readonly key: string;
  readonly kind: PublicDayKind;
  readonly date: CalendarDate;
}

interface Eve {
  readonly key: string;
  readonly month: number;
  readonly day: number;
}

interface CountryDays {
  readonly holidays: (year: number) => readonly Holiday[];
  readonly eves: readonly Eve[];
}

const DECEMBER = 12;

const DAYS_BY_COUNTRY: Readonly<Record<HolidayCountry, CountryDays>> = {
  BE: {
    holidays: belgianHolidays,
    eves: [
      { key: "christmas-eve", month: DECEMBER, day: 24 },
      { key: "new-years-eve", month: DECEMBER, day: 31 },
    ],
  },
};

export function publicDaysOf(
  country: HolidayCountry,
  year: number,
): readonly PublicDay[] {
  const { holidays, eves } = DAYS_BY_COUNTRY[country];
  return [
    ...holidays(year).map(({ key, date }): PublicDay => ({
      key,
      kind: "holiday",
      date,
    })),
    ...eves.map(({ key, month, day }): PublicDay => ({
      key,
      kind: "eve",
      date: unsafeCalendarDate(year, month, day),
    })),
  ].sort((left, right) => compareCalendarDates(left.date, right.date));
}

export function publicDaysBetween(
  country: HolidayCountry,
  from: CalendarDate,
  to: CalendarDate,
): readonly PublicDay[] {
  const days: PublicDay[] = [];
  for (let year = from.year; year <= to.year; year += 1) {
    days.push(
      ...publicDaysOf(country, year).filter(
        ({ date }) =>
          compareCalendarDates(date, from) >= 0 &&
          compareCalendarDates(date, to) <= 0,
      ),
    );
  }
  return days;
}
