import type { BandPoint, TimePoint } from "./chart-geometry";

export type CorridorSide = "inside" | "above" | "below";

export const OUTSIDE_SIDES: readonly CorridorSide[] = ["above", "below"];

export interface BandBounds {
  readonly low: number;
  readonly high: number;
}

export interface CorridorSegment {
  readonly outside: boolean;
  readonly points: readonly TimePoint[];
}

interface Piece {
  readonly from: TimePoint;
  readonly to: TimePoint;
  readonly outside: boolean;
}

const timeOf = (point: { readonly date: Date }): number => point.date.getTime();

function between(start: number, end: number, share: number): number {
  return start + (end - start) * share;
}

function sortedByTime<Point extends { readonly date: Date }>(
  points: readonly Point[],
): Point[] {
  return [...points].sort((left, right) => timeOf(left) - timeOf(right));
}

function boundsAtTime(
  band: readonly BandPoint[],
  time: number,
): BandBounds | null {
  const first = band[0];
  const last = band.at(-1);
  if (first === undefined || last === undefined) {
    return null;
  }
  if (time < timeOf(first) || time > timeOf(last)) {
    return null;
  }
  const nextIndex = band.findIndex((point) => timeOf(point) >= time);
  const next = band[nextIndex];
  const previous = band[Math.max(0, nextIndex - 1)];
  if (next === undefined || previous === undefined) {
    return null;
  }
  const span = timeOf(next) - timeOf(previous);
  const share = span === 0 ? 0 : (time - timeOf(previous)) / span;
  return {
    low: between(previous.low, next.low, share),
    high: between(previous.high, next.high, share),
  };
}

export function bandBoundsAt(
  band: readonly BandPoint[],
  date: Date,
): BandBounds | null {
  return boundsAtTime(sortedByTime(band), date.getTime());
}

export function corridorSideOf(
  value: number,
  bounds: BandBounds | null,
): CorridorSide | null {
  if (bounds === null) {
    return null;
  }
  if (value > bounds.high) {
    return "above";
  }
  return value < bounds.low ? "below" : "inside";
}

function valueAt(from: TimePoint, to: TimePoint, time: number): number {
  const span = timeOf(to) - timeOf(from);
  return span === 0
    ? from.value
    : between(from.value, to.value, (time - timeOf(from)) / span);
}

function crossingTime(
  start: number,
  end: number,
  gapAtStart: number,
  gapAtEnd: number,
): number | null {
  return gapAtStart * gapAtEnd < 0
    ? start + ((end - start) * gapAtStart) / (gapAtStart - gapAtEnd)
    : null;
}

function crossingsWithin(
  from: TimePoint,
  to: TimePoint,
  band: readonly BandPoint[],
  start: number,
  end: number,
): number[] {
  const atStart = boundsAtTime(band, start);
  const atEnd = boundsAtTime(band, end);
  if (atStart === null || atEnd === null) {
    return [];
  }
  const lineAtStart = valueAt(from, to, start);
  const lineAtEnd = valueAt(from, to, end);
  return [
    crossingTime(
      start,
      end,
      lineAtStart - atStart.high,
      lineAtEnd - atEnd.high,
    ),
    crossingTime(start, end, lineAtStart - atStart.low, lineAtEnd - atEnd.low),
  ].filter((time): time is number => time !== null);
}

function breakTimes(
  from: TimePoint,
  to: TimePoint,
  band: readonly BandPoint[],
): number[] {
  const start = timeOf(from);
  const end = timeOf(to);
  const bandTimes = band
    .map(timeOf)
    .filter((time) => time > start && time < end);
  const edges = [start, ...bandTimes, end];
  const crossings = edges
    .slice(1)
    .flatMap((edge, index) =>
      crossingsWithin(from, to, band, edges[index] ?? start, edge),
    );
  return [...new Set([...edges, ...crossings])].sort(
    (left, right) => left - right,
  );
}

function isOutside(
  from: TimePoint,
  to: TimePoint,
  band: readonly BandPoint[],
  time: number,
  sides: readonly CorridorSide[],
): boolean {
  const side = corridorSideOf(
    valueAt(from, to, time),
    boundsAtTime(band, time),
  );
  return side !== null && sides.includes(side);
}

function piecesOf(
  from: TimePoint,
  to: TimePoint,
  band: readonly BandPoint[],
  sides: readonly CorridorSide[],
): Piece[] {
  const times = breakTimes(from, to, band);
  return times.slice(1).map((end, index) => {
    const start = times[index] ?? end;
    return {
      from: { date: new Date(start), value: valueAt(from, to, start) },
      to: { date: new Date(end), value: valueAt(from, to, end) },
      outside: isOutside(from, to, band, (start + end) / 2, sides),
    };
  });
}

function mergedSegments(pieces: readonly Piece[]): CorridorSegment[] {
  const segments: { outside: boolean; points: TimePoint[] }[] = [];
  for (const piece of pieces) {
    const current = segments.at(-1);
    if (current?.outside === piece.outside) {
      current.points.push(piece.to);
    } else {
      segments.push({ outside: piece.outside, points: [piece.from, piece.to] });
    }
  }
  return segments;
}

export function splitAtCorridor(
  points: readonly TimePoint[],
  band: readonly BandPoint[],
  sides: readonly CorridorSide[] = OUTSIDE_SIDES,
): readonly CorridorSegment[] {
  const line = sortedByTime(points);
  const sortedBand = sortedByTime(band);
  const only = line[0];
  if (line.length === 1 && only !== undefined) {
    const side = corridorSideOf(
      only.value,
      boundsAtTime(sortedBand, timeOf(only)),
    );
    return [{ outside: side !== null && sides.includes(side), points: line }];
  }
  if (sortedBand.length < 2) {
    return line.length === 0 ? [] : [{ outside: false, points: line }];
  }
  const pieces = line.slice(1).flatMap((to, index) => {
    const from = line[index];
    return from === undefined ? [] : piecesOf(from, to, sortedBand, sides);
  });
  return mergedSegments(pieces);
}
