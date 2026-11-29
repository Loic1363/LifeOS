import type { CalendarDateText, Occurrence } from "@lifeos/contracts";
import { addDays, daysBetween } from "../../data";
import type { EventDensity } from "../../ui";

export const MINUTES_PER_HOUR = 60;
export const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
export const OPEN_ENDED_MINUTES = 60;
export const MIN_BLOCK_MINUTES = 30;
export const MAX_BAR_LANES = 3;

const LINE_BELOW_MINUTES = 45;
const REGULAR_FROM_MINUTES = 60;
const TALL_FROM_MINUTES = 90;

export function minuteOf(time: string): number {
  const [hours = "0", minutes = "0"] = time.split(":");
  return Number(hours) * MINUTES_PER_HOUR + Number(minutes);
}

export function durationMinutes(occurrence: Occurrence): number {
  if (occurrence.startTime === null) {
    return 0;
  }
  if (occurrence.endTime === null) {
    return OPEN_ENDED_MINUTES;
  }
  return (
    daysBetween(occurrence.startDate, occurrence.endDate) * MINUTES_PER_DAY +
    minuteOf(occurrence.endTime) -
    minuteOf(occurrence.startTime)
  );
}

export function isShownInTimeGrid(occurrence: Occurrence): boolean {
  return (
    !occurrence.allDay &&
    occurrence.startTime !== null &&
    durationMinutes(occurrence) < MINUTES_PER_DAY
  );
}

export function lastDayOf(occurrence: Occurrence): CalendarDateText {
  const endsAtMidnight =
    !occurrence.allDay &&
    occurrence.endTime === "00:00" &&
    occurrence.endDate > occurrence.startDate;
  return endsAtMidnight ? addDays(occurrence.endDate, -1) : occurrence.endDate;
}

export interface DaySegment {
  readonly occurrence: Occurrence;
  readonly startMinute: number;
  readonly endMinute: number;
}

export function daySegments(
  occurrences: readonly Occurrence[],
  day: CalendarDateText,
): readonly DaySegment[] {
  return occurrences.filter(isShownInTimeGrid).flatMap((occurrence) => {
    const start =
      daysBetween(day, occurrence.startDate) * MINUTES_PER_DAY +
      minuteOf(occurrence.startTime ?? "00:00");
    const end = start + durationMinutes(occurrence);
    const startMinute = Math.max(0, start);
    const endMinute = Math.min(MINUTES_PER_DAY, end);
    return endMinute > startMinute
      ? [{ occurrence, startMinute, endMinute }]
      : [];
  });
}

export interface PlacedSegment extends DaySegment {
  readonly lane: number;
  readonly lanes: number;
}

function shownEnd(segment: DaySegment): number {
  return Math.max(segment.endMinute, segment.startMinute + MIN_BLOCK_MINUTES);
}

function bySpan(left: DaySegment, right: DaySegment): number {
  return (
    left.startMinute - right.startMinute ||
    right.endMinute - left.endMinute ||
    left.occurrence.title.localeCompare(right.occurrence.title, "en") ||
    left.occurrence.key.localeCompare(right.occurrence.key, "en")
  );
}

function placeCluster(cluster: readonly DaySegment[]): PlacedSegment[] {
  const laneEnds: number[] = [];
  const lanes = cluster.map((segment) => {
    const free = laneEnds.findIndex((end) => end <= segment.startMinute);
    const lane = free === -1 ? laneEnds.length : free;
    laneEnds[lane] = shownEnd(segment);
    return lane;
  });
  return cluster.map((segment, index) => ({
    ...segment,
    lane: lanes[index] ?? 0,
    lanes: laneEnds.length,
  }));
}

export function placeInLanes(
  segments: readonly DaySegment[],
): readonly PlacedSegment[] {
  const placed: PlacedSegment[] = [];
  let cluster: DaySegment[] = [];
  let clusterEnd = 0;
  for (const segment of [...segments].sort(bySpan)) {
    if (cluster.length > 0 && segment.startMinute >= clusterEnd) {
      placed.push(...placeCluster(cluster));
      cluster = [];
      clusterEnd = 0;
    }
    cluster.push(segment);
    clusterEnd = Math.max(clusterEnd, shownEnd(segment));
  }
  placed.push(...placeCluster(cluster));
  return placed;
}

export function busyHours(
  segments: readonly DaySegment[],
): ReadonlySet<number> {
  const hours = new Set<number>();
  for (const segment of segments) {
    const last = Math.ceil(segment.endMinute / MINUTES_PER_HOUR);
    for (
      let hour = Math.floor(segment.startMinute / MINUTES_PER_HOUR);
      hour < last;
      hour += 1
    ) {
      hours.add(hour);
    }
  }
  return hours;
}

export function densityOf(minutes: number): EventDensity {
  if (minutes < LINE_BELOW_MINUTES) {
    return "line";
  }
  if (minutes < REGULAR_FROM_MINUTES) {
    return "short";
  }
  return minutes < TALL_FROM_MINUTES ? "regular" : "tall";
}

export interface PlacedBar {
  readonly occurrence: Occurrence;
  readonly column: number;
  readonly span: number;
  readonly lane: number;
  readonly continuesBefore: boolean;
  readonly continuesAfter: boolean;
}

function byFirstDay(left: Occurrence, right: Occurrence): number {
  return (
    left.startDate.localeCompare(right.startDate) ||
    lastDayOf(right).localeCompare(lastDayOf(left)) ||
    left.title.localeCompare(right.title, "en") ||
    left.key.localeCompare(right.key, "en")
  );
}

export function allDayBars(
  occurrences: readonly Occurrence[],
  days: readonly CalendarDateText[],
): readonly PlacedBar[] {
  const first = days[0];
  const last = days.at(-1);
  if (first === undefined || last === undefined) {
    return [];
  }
  const laneEnds: number[] = [];
  return occurrences
    .filter(
      (occurrence) =>
        !isShownInTimeGrid(occurrence) &&
        occurrence.startDate <= last &&
        lastDayOf(occurrence) >= first,
    )
    .sort(byFirstDay)
    .map((occurrence) => {
      const lastDay = lastDayOf(occurrence);
      const column = Math.max(0, daysBetween(first, occurrence.startDate));
      const endColumn = Math.min(days.length - 1, daysBetween(first, lastDay));
      const free = laneEnds.findIndex((end) => end < column);
      const lane = free === -1 ? laneEnds.length : free;
      laneEnds[lane] = endColumn;
      return {
        occurrence,
        column,
        span: endColumn - column + 1,
        lane,
        continuesBefore: occurrence.startDate < first,
        continuesAfter: lastDay > last,
      };
    });
}

export interface HiddenBars {
  readonly column: number;
  readonly count: number;
}

export interface LimitedBars {
  readonly bars: readonly PlacedBar[];
  readonly hidden: readonly HiddenBars[];
  readonly lanes: number;
}

export function limitBars(
  bars: readonly PlacedBar[],
  dayCount: number,
): LimitedBars {
  const lanes = bars.reduce((most, bar) => Math.max(most, bar.lane + 1), 0);
  if (lanes <= MAX_BAR_LANES || dayCount === 1) {
    return { bars, hidden: [], lanes };
  }
  const keptLanes = MAX_BAR_LANES - 1;
  const hidden: HiddenBars[] = [];
  for (let column = 0; column < dayCount; column += 1) {
    const count = bars.filter(
      (bar) =>
        bar.lane >= keptLanes &&
        bar.column <= column &&
        column < bar.column + bar.span,
    ).length;
    if (count > 0) {
      hidden.push({ column, count });
    }
  }
  return {
    bars: bars.filter((bar) => bar.lane < keptLanes),
    hidden,
    lanes: MAX_BAR_LANES,
  };
}
