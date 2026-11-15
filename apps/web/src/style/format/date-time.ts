const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const twoDigits = (value: number): string => String(value).padStart(2, "0");

export function formatTime(date: Date): string {
  return `${twoDigits(date.getHours())}:${twoDigits(date.getMinutes())}`;
}

export function formatDate(date: Date): string {
  const weekday = WEEKDAYS[date.getDay()] ?? "";
  const month = MONTHS[date.getMonth()] ?? "";
  return `${weekday} ${String(date.getDate())} ${month}`;
}

export function formatDayDistance(daysAgo: number): string {
  if (daysAgo <= 0) {
    return "Today";
  }
  return daysAgo === 1 ? "Yesterday" : `${String(daysAgo)} days ago`;
}

export function formatWeekday(date: Date): string {
  return WEEKDAYS[date.getDay()] ?? "";
}

export function formatDayMonth(date: Date): string {
  return `${String(date.getDate())} ${MONTHS[date.getMonth()] ?? ""}`;
}

export function formatMonth(date: Date): string {
  return MONTHS[date.getMonth()] ?? "";
}

export function formatMonthYear(date: Date): string {
  return `${MONTHS[date.getMonth()] ?? ""} ${String(date.getFullYear())}`;
}

export function formatLongDate(date: Date): string {
  return `${formatDate(date)} ${String(date.getFullYear())}`;
}

export function formatDayRange(from: Date, to: Date): string {
  return `${formatDayMonth(from)} – ${formatDayMonth(to)}`;
}

export function formatWeekdaySpan(from: Date, to: Date): string {
  const first = formatWeekday(from);
  const last = formatWeekday(to);
  return first === last ? first : `${first}–${last}`;
}

export function formatWeekNumber(isoWeek: string): string {
  return `W${isoWeek.slice(isoWeek.indexOf("W") + 1)}`;
}

export function formatWeekName(isoWeek: string): string {
  return `Week ${String(Number(isoWeek.slice(isoWeek.indexOf("W") + 1)))}`;
}

export function formatShortDate(date: Date): string {
  return `${twoDigits(date.getDate())}/${twoDigits(date.getMonth() + 1)}/${String(date.getFullYear())}`;
}

export function formatDayMonthYear(date: Date): string {
  return `${formatDayMonth(date)} ${String(date.getFullYear())}`;
}

const MILLISECONDS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;

export function formatTimeAgo(moment: Date, now: Date): string {
  const minutes = Math.floor(
    (now.getTime() - moment.getTime()) / MILLISECONDS_PER_MINUTE,
  );
  if (minutes < 1) {
    return "just now";
  }
  if (minutes < MINUTES_PER_HOUR) {
    return `${String(minutes)} min ago`;
  }
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  if (hours < HOURS_PER_DAY) {
    return `${String(hours)} h ago`;
  }
  return `on ${formatDayMonth(moment)} at ${formatTime(moment)}`;
}

const FULL_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export function formatDayHeading(date: Date): string {
  return `${formatWeekday(date)} ${String(date.getDate())}`;
}

export function formatFullMonthYear(date: Date): string {
  return `${FULL_MONTHS[date.getMonth()] ?? ""} ${String(date.getFullYear())}`;
}

export function formatHourLabel(hour: number): string {
  return `${twoDigits(hour)}:00`;
}

export function formatCalendarRange(from: Date, to: Date): string {
  if (from.getFullYear() !== to.getFullYear()) {
    return `${formatDayMonthYear(from)} – ${formatDayMonthYear(to)}`;
  }
  if (from.getMonth() !== to.getMonth()) {
    return `${formatDayMonth(from)} – ${formatDayMonthYear(to)}`;
  }
  return `${String(from.getDate())} – ${formatDayMonthYear(to)}`;
}
