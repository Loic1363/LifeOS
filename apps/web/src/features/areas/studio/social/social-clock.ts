const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
const DIGITS = 2;

const twoDigits = (value: number): string =>
  String(value).padStart(DIGITS, "0");

export function clockOf(minute: number): string {
  const within =
    ((Math.round(minute) % MINUTES_PER_DAY) + MINUTES_PER_DAY) %
    MINUTES_PER_DAY;
  return `${twoDigits(Math.floor(within / MINUTES_PER_HOUR))}:${twoDigits(within % MINUTES_PER_HOUR)}`;
}

export const SECONDS_PER_MINUTE = 60;
