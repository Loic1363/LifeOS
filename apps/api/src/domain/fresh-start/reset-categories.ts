import {
  type CalendarDate,
  compareCalendarDates,
} from "../calendar/calendar-date.js";

export const RESET_CATEGORIES = [
  "drinks",
  "outings",
  "gym",
  "daily",
  "milestones",
  "plans",
] as const;

export type ResetCategory = (typeof RESET_CATEGORIES)[number];

export type CategoryStarts = Readonly<
  Record<ResetCategory, CalendarDate | null>
>;

export interface CategoryReset {
  readonly startDate: CalendarDate;
  readonly categories: readonly ResetCategory[];
}

export function isResetCategory(text: string): text is ResetCategory {
  return RESET_CATEGORIES.some((category) => category === text);
}

export function resetCategoriesOf(
  texts: readonly string[],
): readonly ResetCategory[] {
  return RESET_CATEGORIES.filter((category) => texts.includes(category));
}

function latestOf(
  known: CalendarDate | null,
  candidate: CalendarDate,
): CalendarDate {
  return known === null || compareCalendarDates(candidate, known) > 0
    ? candidate
    : known;
}

export function categoryStarts(
  resets: readonly CategoryReset[],
): CategoryStarts {
  const starts: Record<ResetCategory, CalendarDate | null> = {
    drinks: null,
    outings: null,
    gym: null,
    daily: null,
    milestones: null,
    plans: null,
  };
  for (const reset of resets) {
    for (const category of reset.categories) {
      starts[category] = latestOf(starts[category], reset.startDate);
    }
  }
  return starts;
}
