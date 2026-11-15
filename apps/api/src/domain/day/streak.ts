import {
  type CalendarDate,
  previousDay,
  toDayNumber,
} from "../calendar/calendar-date.js";

export interface Streak {
  readonly current: number;
  readonly longest: number;
}

export const NO_STREAK: Streak = { current: 0, longest: 0 };

function sortedDayNumbers(dates: readonly CalendarDate[]): readonly number[] {
  return [...new Set(dates.map(toDayNumber))].sort(
    (left, right) => left - right,
  );
}

function longestRun(dayNumbers: readonly number[]): number {
  let longest = 0;
  let run = 0;
  let previous: number | undefined;
  for (const dayNumber of dayNumbers) {
    run = previous !== undefined && dayNumber === previous + 1 ? run + 1 : 1;
    previous = dayNumber;
    longest = Math.max(longest, run);
  }
  return longest;
}

function runEndingAt(logged: ReadonlySet<number>, end: number): number {
  let length = 0;
  let day = end;
  while (logged.has(day)) {
    length += 1;
    day -= 1;
  }
  return length;
}

export function computeStreak(
  loggedDates: readonly CalendarDate[],
  today: CalendarDate,
): Streak {
  const dayNumbers = sortedDayNumbers(loggedDates);
  const logged = new Set(dayNumbers);
  const todayNumber = toDayNumber(today);
  const yesterdayNumber = toDayNumber(previousDay(today));
  const current = logged.has(todayNumber)
    ? runEndingAt(logged, todayNumber)
    : runEndingAt(logged, yesterdayNumber);
  return { current, longest: longestRun(dayNumbers) };
}
