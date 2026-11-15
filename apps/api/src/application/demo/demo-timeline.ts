import {
  type CalendarDate,
  addDays,
  daysBetween,
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import { isoWeekday } from "../../domain/calendar/iso-week.js";

export const DEMO_START_DATE = unsafeCalendarDate(2025, 10, 20);
export const FAST_PHASE_DAYS = 35;
export const ALWAYS_LOGGED_RECENT_DAYS = 12;

const FRIDAY = 5;
const SATURDAY = 6;
const SLOW_PHASE_FINAL_ALCOHOL_LEVEL = 0.55;
const FAST_PHASE_ALCOHOL_LEVEL = 0.35;

export interface DemoDay {
  readonly index: number;
  readonly date: CalendarDate;
  readonly isFirst: boolean;
  readonly isLast: boolean;
  readonly isWeekendNight: boolean;
  readonly inAlwaysLoggedTail: boolean;
  readonly alcoholLevel: number;
}

export interface DemoTimeline {
  readonly today: CalendarDate;
  readonly lastIndex: number;
  readonly fastPhaseStartIndex: number;
  readonly days: readonly DemoDay[];
}

function alcoholLevelAt(index: number, fastPhaseStartIndex: number): number {
  if (index >= fastPhaseStartIndex) {
    return FAST_PHASE_ALCOHOL_LEVEL;
  }
  const progress = index / fastPhaseStartIndex;
  return 1 - (1 - SLOW_PHASE_FINAL_ALCOHOL_LEVEL) * progress;
}

export function createDemoTimeline(today: CalendarDate): DemoTimeline {
  const lastIndex = daysBetween(DEMO_START_DATE, today);
  if (lastIndex <= FAST_PHASE_DAYS) {
    throw new Error(
      `Demo data needs a today after ${formatCalendarDate(addDays(DEMO_START_DATE, FAST_PHASE_DAYS))}, got ${formatCalendarDate(today)}`,
    );
  }
  const fastPhaseStartIndex = lastIndex - FAST_PHASE_DAYS;
  const days: DemoDay[] = [];
  for (let index = 0; index <= lastIndex; index += 1) {
    const date = addDays(DEMO_START_DATE, index);
    const weekday = isoWeekday(date);
    days.push({
      index,
      date,
      isFirst: index === 0,
      isLast: index === lastIndex,
      isWeekendNight: weekday === FRIDAY || weekday === SATURDAY,
      inAlwaysLoggedTail: index > lastIndex - ALWAYS_LOGGED_RECENT_DAYS,
      alcoholLevel: alcoholLevelAt(index, fastPhaseStartIndex),
    });
  }
  return { today, lastIndex, fastPhaseStartIndex, days };
}
