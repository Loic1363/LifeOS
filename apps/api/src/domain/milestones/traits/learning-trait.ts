import {
  type CalendarDate,
  formatCalendarDate,
} from "../../calendar/calendar-date.js";
import { type DayLog, isLogged } from "../../day/day-log.js";
import {
  type ReadingMark,
  withPagesRead,
} from "../../learning/reading-progress.js";
import type { EpisodeViewing } from "../../score/english-episodes-criterion.js";
import { NO_DATA, type TraitReading, measured } from "./trait.js";
import { isInside, perWeek, windowOfWeeks } from "./trait-window.js";

export const LEARNING_WINDOW_WEEKS = 2;
export const LEARNING_DAY_MIN_PAGES = 10;
export const LEARNING_GLASSES_FROM_DAYS = 2;

export interface LearningActivity {
  readonly viewings: readonly EpisodeViewing[];
  readonly books: readonly (readonly ReadingMark[])[];
  readonly senseDays: readonly CalendarDate[];
}

function pagesPerDay(
  books: readonly (readonly ReadingMark[])[],
): ReadonlyMap<string, number> {
  const pages = new Map<string, number>();
  for (const marks of books) {
    for (const entry of withPagesRead(marks)) {
      const key = formatCalendarDate(entry.day);
      pages.set(key, (pages.get(key) ?? 0) + entry.pagesRead);
    }
  }
  return pages;
}

export function learningDays(
  activity: LearningActivity,
): readonly CalendarDate[] {
  const days = new Map<string, CalendarDate>();
  const keep = (day: CalendarDate): void => {
    days.set(formatCalendarDate(day), day);
  };
  activity.viewings
    .filter((viewing) => viewing.audioLanguage === "english")
    .forEach((viewing) => {
      keep(viewing.day);
    });
  activity.senseDays.forEach(keep);
  const pages = pagesPerDay(activity.books);
  for (const marks of activity.books) {
    for (const mark of marks) {
      if (
        (pages.get(formatCalendarDate(mark.day)) ?? 0) >= LEARNING_DAY_MIN_PAGES
      ) {
        keep(mark.day);
      }
    }
  }
  return [...days.values()];
}

function hasEntryInside(
  activity: LearningActivity,
  isInWindow: (day: CalendarDate) => boolean,
): boolean {
  return (
    activity.viewings.some((viewing) => isInWindow(viewing.day)) ||
    activity.senseDays.some(isInWindow) ||
    activity.books.some((marks) => marks.some((mark) => isInWindow(mark.day)))
  );
}

export function learningReading(
  activity: LearningActivity,
  days: readonly DayLog[],
  weekEnd: CalendarDate,
): TraitReading {
  const window = windowOfWeeks(weekEnd, LEARNING_WINDOW_WEEKS);
  const isInWindow = (day: CalendarDate): boolean => isInside(day, window);
  const used =
    hasEntryInside(activity, isInWindow) ||
    days.some((day) => isInWindow(day.date) && isLogged(day));
  if (!used) {
    return NO_DATA;
  }
  return measured(
    perWeek(learningDays(activity).filter(isInWindow).length, window),
    LEARNING_GLASSES_FROM_DAYS,
    LEARNING_GLASSES_FROM_DAYS,
  );
}
