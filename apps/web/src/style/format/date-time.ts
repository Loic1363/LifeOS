import { ENGLISH, type FormatContext } from "./format-context";

const MILLISECONDS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;

const twoDigits = (value: number): string => String(value).padStart(2, "0");

export function dateTimeFormats({
  dates,
  words,
}: Pick<FormatContext, "dates" | "words">) {
  function formatTime(date: Date): string {
    return `${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
  }

  function formatDate(date: Date): string {
    return `${dates.weekday(date)} ${formatDayMonth(date)}`;
  }

  function formatDayDistance(daysAgo: number): string {
    if (daysAgo <= 0) {
      return words.date.today;
    }
    return daysAgo === 1 ? words.date.yesterday : words.date.daysAgo(daysAgo);
  }

  function formatWeekday(date: Date): string {
    return dates.weekday(date);
  }

  function formatDayMonth(date: Date): string {
    return `${dates.dayOfMonth(date)} ${dates.month(date)}`;
  }

  function formatMonth(date: Date): string {
    return dates.month(date);
  }

  function formatMonthYear(date: Date): string {
    return `${dates.month(date)} ${String(date.getFullYear())}`;
  }

  function formatLongDate(date: Date): string {
    return `${formatDate(date)} ${String(date.getFullYear())}`;
  }

  function formatDayRange(from: Date, to: Date): string {
    return `${formatDayMonth(from)} – ${formatDayMonth(to)}`;
  }

  function formatWeekdaySpan(from: Date, to: Date): string {
    const first = formatWeekday(from);
    const last = formatWeekday(to);
    return first === last ? first : `${first}–${last}`;
  }

  function formatWeekNumber(isoWeek: string): string {
    return words.date.shortWeek(isoWeek.slice(isoWeek.indexOf("W") + 1));
  }

  function formatWeekName(isoWeek: string): string {
    return words.date.week(Number(isoWeek.slice(isoWeek.indexOf("W") + 1)));
  }

  function formatShortDate(date: Date): string {
    return `${twoDigits(date.getDate())}/${twoDigits(date.getMonth() + 1)}/${String(date.getFullYear())}`;
  }

  function formatDayMonthYear(date: Date): string {
    return `${formatDayMonth(date)} ${String(date.getFullYear())}`;
  }

  function formatTimeAgo(moment: Date, now: Date): string {
    const minutes = Math.floor(
      (now.getTime() - moment.getTime()) / MILLISECONDS_PER_MINUTE,
    );
    if (minutes < 1) {
      return words.date.justNow;
    }
    if (minutes < MINUTES_PER_HOUR) {
      return words.date.minutesAgo(minutes);
    }
    const hours = Math.floor(minutes / MINUTES_PER_HOUR);
    if (hours < HOURS_PER_DAY) {
      return words.date.hoursAgo(hours);
    }
    return words.date.onDayAt(formatDayMonth(moment), formatTime(moment));
  }

  function formatDayHeading(date: Date): string {
    return `${formatWeekday(date)} ${dates.dayOfMonth(date)}`;
  }

  function formatFullMonthYear(date: Date): string {
    return `${dates.monthInFull(date)} ${String(date.getFullYear())}`;
  }

  function formatWeekdayInFull(date: Date): string {
    return dates.weekdayInFull(date);
  }

  function formatMonthInFull(date: Date): string {
    return dates.monthInFull(date);
  }

  function formatDayInFull(date: Date): string {
    return `${dates.weekdayInFull(date)} ${dates.dayOfMonth(date)} ${dates.monthInFull(date)}`;
  }

  function formatFullDate(date: Date): string {
    return `${formatDayInFull(date)} ${String(date.getFullYear())}`;
  }

  function formatDayOfMonth(date: Date): string {
    return dates.dayOfMonth(date);
  }

  function formatHourLabel(hour: number): string {
    return `${twoDigits(hour)}:00`;
  }

  function formatCalendarRange(from: Date, to: Date): string {
    if (from.getFullYear() !== to.getFullYear()) {
      return `${formatDayMonthYear(from)} – ${formatDayMonthYear(to)}`;
    }
    if (from.getMonth() !== to.getMonth()) {
      return `${formatDayMonth(from)} – ${formatDayMonthYear(to)}`;
    }
    return `${dates.dayOfMonth(from)} – ${formatDayMonthYear(to)}`;
  }

  return {
    formatTime,
    formatDate,
    formatDayDistance,
    formatWeekday,
    formatDayMonth,
    formatMonth,
    formatMonthYear,
    formatLongDate,
    formatDayRange,
    formatWeekdaySpan,
    formatWeekNumber,
    formatWeekName,
    formatShortDate,
    formatDayMonthYear,
    formatTimeAgo,
    formatDayHeading,
    formatFullMonthYear,
    formatWeekdayInFull,
    formatMonthInFull,
    formatDayInFull,
    formatFullDate,
    formatDayOfMonth,
    formatHourLabel,
    formatCalendarRange,
  };
}

export const {
  formatTime,
  formatDate,
  formatDayDistance,
  formatWeekday,
  formatDayMonth,
  formatMonth,
  formatMonthYear,
  formatLongDate,
  formatDayRange,
  formatWeekdaySpan,
  formatWeekNumber,
  formatWeekName,
  formatShortDate,
  formatDayMonthYear,
  formatTimeAgo,
  formatDayHeading,
  formatFullMonthYear,
  formatHourLabel,
  formatCalendarRange,
} = dateTimeFormats(ENGLISH);
