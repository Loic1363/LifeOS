import type { CalendarDate } from "../calendar/calendar-date.js";
import { MINUTES_PER_DAY } from "../calendar/time-of-day.js";
import {
  type DatePeriod,
  type LogDaySpan,
  type SocialOuting,
  latestFirst,
  outingsIn,
  spanOfLogDay,
} from "./social-outing.js";

export const EVENING_RANGES_DAYS = 21;
export const EVENING_RANGES_MOST = 9;
export const DURATIONS_MOST = 30;

const CANCELLING_RESULTANT = 1e-9;

export interface TimedOuting {
  readonly outing: SocialOuting;
  readonly span: LogDaySpan;
}

export interface EveningMoment {
  readonly date: CalendarDate;
  readonly minute: number;
}

export interface EveningLength {
  readonly date: CalendarDate;
  readonly minutes: number;
}

export interface EveningAverages {
  readonly homeMinute: number | null;
  readonly minutes: number | null;
  readonly latestReturn: EveningMoment | null;
  readonly withoutEnd: number;
}

export interface TimedOutings {
  readonly timed: readonly TimedOuting[];
  readonly withoutEnd: number;
}

export function timedOutings(
  outings: readonly SocialOuting[],
  period: DatePeriod,
): TimedOutings {
  const read = latestFirst(outingsIn(outings, period));
  const timed = read.flatMap((outing) => {
    const span = spanOfLogDay(outing);
    return span === null ? [] : [{ outing, span }];
  });
  return { timed, withoutEnd: read.length - timed.length };
}

function minuteWithinDay(minute: number): number {
  return ((minute % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

export function circularMeanMinute(minutes: readonly number[]): number | null {
  if (minutes.length === 0) {
    return null;
  }
  let east = 0;
  let north = 0;
  for (const minute of minutes) {
    const angle = (minuteWithinDay(minute) / MINUTES_PER_DAY) * 2 * Math.PI;
    east += Math.cos(angle);
    north += Math.sin(angle);
  }
  if (Math.hypot(east, north) / minutes.length < CANCELLING_RESULTANT) {
    return null;
  }
  const angle = Math.atan2(north, east);
  const minute = Math.round((angle / (2 * Math.PI)) * MINUTES_PER_DAY);
  return minuteWithinDay(minute);
}

function lengthOf(span: LogDaySpan): number {
  return span.to - span.from;
}

export function eveningAverages(
  outings: readonly SocialOuting[],
  period: DatePeriod,
): EveningAverages {
  const { timed, withoutEnd } = timedOutings(outings, period);
  if (timed.length === 0) {
    return { homeMinute: null, minutes: null, latestReturn: null, withoutEnd };
  }
  const latest = timed.reduce((best, item) =>
    item.span.to > best.span.to ? item : best,
  );
  const total = timed.reduce((sum, item) => sum + lengthOf(item.span), 0);
  return {
    homeMinute: circularMeanMinute(timed.map((item) => item.span.to)),
    minutes: total / timed.length,
    latestReturn: { date: latest.outing.date, minute: latest.span.to },
    withoutEnd,
  };
}

export function latestDurations(
  outings: readonly SocialOuting[],
  period: DatePeriod,
): readonly EveningLength[] {
  return timedOutings(outings, period)
    .timed.slice(0, DURATIONS_MOST)
    .map((item) => ({ date: item.outing.date, minutes: lengthOf(item.span) }))
    .reverse();
}

export function eveningRanges(
  outings: readonly SocialOuting[],
  period: DatePeriod,
): TimedOutings {
  const { timed, withoutEnd } = timedOutings(outings, period);
  return { timed: timed.slice(0, EVENING_RANGES_MOST), withoutEnd };
}

export interface LongestEvening {
  readonly longest: EveningLength | null;
  readonly withoutEnd: number;
}

export function longestEvening(
  outings: readonly SocialOuting[],
  period: DatePeriod,
): LongestEvening {
  const { timed, withoutEnd } = timedOutings(outings, period);
  const longest = timed.reduce<TimedOuting | null>(
    (best, item) =>
      best === null || lengthOf(item.span) > lengthOf(best.span) ? item : best,
    null,
  );
  return {
    longest:
      longest === null
        ? null
        : { date: longest.outing.date, minutes: lengthOf(longest.span) },
    withoutEnd,
  };
}
