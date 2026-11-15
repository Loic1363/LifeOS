import { type Validated, invalidField, valid } from "../validation/issue.js";

export const MINUTES_PER_HOUR = 60;
export const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;

const TIME_OF_DAY_TEXT = /^(\d{2}):(\d{2})$/;

export function parseMinuteOfDay(
  text: string,
  path: readonly string[] = [],
): Validated<number> {
  const match = TIME_OF_DAY_TEXT.exec(text);
  if (!match) {
    return invalidField(path, "must be a time of day in HH:MM format");
  }
  const [, hours, minutes] = match;
  const hour = Number(hours);
  const minute = Number(minutes);
  if (hour > 23 || minute > 59) {
    return invalidField(path, "must be a time of day in HH:MM format");
  }
  return valid(hour * MINUTES_PER_HOUR + minute);
}

export function formatMinuteOfDay(minute: number): string {
  const withinDay =
    ((minute % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const hours = Math.floor(withinDay / MINUTES_PER_HOUR);
  const minutes = withinDay % MINUTES_PER_HOUR;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function fallsOnNextDay(minute: number): boolean {
  return minute >= MINUTES_PER_DAY;
}
