import {
  VIDEO_DURATION_MAX_SECONDS,
  VIDEO_DURATION_MIN_SECONDS,
} from "@lifeos/contracts";

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const HIGHEST_PART = 59;
const WHOLE_MINUTES = /^\d{1,4}$/;
const MINUTES_AND_SECONDS = /^(\d{1,4}):(\d{2})$/;
const HOURS_MINUTES_AND_SECONDS = /^(\d{1,2}):(\d{2}):(\d{2})$/;
const LENGTH_BEING_TYPED = /^[\d:]{0,8}$/;

export const VIDEO_LENGTH_HINT = "As YouTube shows it, such as 12:34";
export const VIDEO_LENGTH_INVALID =
  "Type the duration as YouTube shows it, such as 12:34 or 1:02:45.";

function withinOneDay(seconds: number): number | null {
  return seconds >= VIDEO_DURATION_MIN_SECONDS &&
    seconds <= VIDEO_DURATION_MAX_SECONDS
    ? seconds
    : null;
}

export function isVideoLengthText(text: string): boolean {
  return LENGTH_BEING_TYPED.test(text);
}

export function parseVideoLength(text: string): number | null {
  const typed = text.trim();
  if (WHOLE_MINUTES.test(typed)) {
    return withinOneDay(Number(typed) * SECONDS_PER_MINUTE);
  }
  const short = MINUTES_AND_SECONDS.exec(typed);
  if (short !== null) {
    const seconds = Number(short[2]);
    return seconds > HIGHEST_PART
      ? null
      : withinOneDay(Number(short[1]) * SECONDS_PER_MINUTE + seconds);
  }
  const long = HOURS_MINUTES_AND_SECONDS.exec(typed);
  if (long === null) {
    return null;
  }
  const minutes = Number(long[2]);
  const seconds = Number(long[3]);
  return minutes > HIGHEST_PART || seconds > HIGHEST_PART
    ? null
    : withinOneDay(
        Number(long[1]) * SECONDS_PER_HOUR +
          minutes * SECONDS_PER_MINUTE +
          seconds,
      );
}
