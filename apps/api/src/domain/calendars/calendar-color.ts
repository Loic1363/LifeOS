export const CALENDAR_COLORS = [
  "body",
  "sleep",
  "activity",
  "heart",
  "drinks",
  "social",
  "neutral",
] as const;

export type CalendarColor = (typeof CALENDAR_COLORS)[number];

export function isCalendarColor(value: string): value is CalendarColor {
  return CALENDAR_COLORS.some((color) => color === value);
}
