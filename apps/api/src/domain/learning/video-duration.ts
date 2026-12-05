export const VIDEO_DURATION_MIN_SECONDS = 1;
export const VIDEO_DURATION_MAX_SECONDS = 86_400;

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const SECONDS_PER_DAY = 86_400;
const DAYS_GROUP = 1;
const HOURS_GROUP = 2;
const MINUTES_GROUP = 3;
const SECONDS_GROUP = 4;
const ISO_DURATION =
  /^P(?:(\d{1,3})D)?(?:T(?:(\d{1,3})H)?(?:(\d{1,5})M)?(?:(\d{1,6})S)?)?$/;

export function isVideoDuration(seconds: number): boolean {
  return (
    Number.isInteger(seconds) &&
    seconds >= VIDEO_DURATION_MIN_SECONDS &&
    seconds <= VIDEO_DURATION_MAX_SECONDS
  );
}

export function parseIsoDuration(text: string): number | null {
  const match = ISO_DURATION.exec(text.trim());
  if (match === null) {
    return null;
  }
  const amountAt = (position: number): number => Number(match[position] ?? 0);
  const total =
    amountAt(DAYS_GROUP) * SECONDS_PER_DAY +
    amountAt(HOURS_GROUP) * SECONDS_PER_HOUR +
    amountAt(MINUTES_GROUP) * SECONDS_PER_MINUTE +
    amountAt(SECONDS_GROUP);
  return isVideoDuration(total) ? total : null;
}
