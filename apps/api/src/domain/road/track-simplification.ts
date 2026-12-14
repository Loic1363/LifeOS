import {
  type Coordinates,
  type PlanePoint,
  planeProjection,
} from "./coordinates.js";
import { LINE_MIN_POINTS, type TrackLine } from "./track-lines.js";

export const TRACK_POINTS_MAX = 600;

interface Candidate {
  readonly line: number;
  readonly point: number;
  readonly importance: number;
}

function segmentDistance(
  point: PlanePoint,
  start: PlanePoint,
  end: PlanePoint,
): number {
  const segmentX = end.x - start.x;
  const segmentY = end.y - start.y;
  const lengthSquared = segmentX ** 2 + segmentY ** 2;
  const along =
    lengthSquared === 0
      ? 0
      : Math.min(
          1,
          Math.max(
            0,
            ((point.x - start.x) * segmentX + (point.y - start.y) * segmentY) /
              lengthSquared,
          ),
        );
  return Math.hypot(
    point.x - (start.x + along * segmentX),
    point.y - (start.y + along * segmentY),
  );
}

function pointAt(points: readonly PlanePoint[], index: number): PlanePoint {
  const point = points[index];
  if (point === undefined) {
    throw new Error(`No point at ${String(index)}`);
  }
  return point;
}

export function pointImportances(points: readonly PlanePoint[]): number[] {
  const importances = points.map(() => Number.POSITIVE_INFINITY);
  const pending: [number, number, number][] = [
    [0, points.length - 1, Number.POSITIVE_INFINITY],
  ];
  for (let next = pending.pop(); next !== undefined; next = pending.pop()) {
    const [first, last, ceiling] = next;
    if (last - first < 2) {
      continue;
    }
    const start = pointAt(points, first);
    const end = pointAt(points, last);
    let farthest = first + 1;
    let farthestDistance = -1;
    for (let index = first + 1; index < last; index += 1) {
      const distance = segmentDistance(pointAt(points, index), start, end);
      if (distance > farthestDistance) {
        farthest = index;
        farthestDistance = distance;
      }
    }
    const importance = Math.min(farthestDistance, ceiling);
    importances[farthest] = importance;
    pending.push([first, farthest, importance], [farthest, last, importance]);
  }
  return importances;
}

function referenceLatitude(lines: readonly TrackLine[]): number {
  const latitudes = lines.flatMap((line) =>
    line.map((point) => point.latitude),
  );
  return (
    latitudes.reduce((sum, latitude) => sum + latitude, 0) / latitudes.length
  );
}

function longestLines(
  lines: readonly TrackLine[],
  count: number,
): readonly TrackLine[] {
  const kept = new Set(
    lines
      .map((line, index) => ({ index, length: line.length }))
      .sort(
        (left, right) => right.length - left.length || left.index - right.index,
      )
      .slice(0, count)
      .map((entry) => entry.index),
  );
  return lines.filter((_, index) => kept.has(index));
}

function interiorCandidates(lines: readonly TrackLine[]): Candidate[] {
  const project = planeProjection(referenceLatitude(lines));
  return lines.flatMap((line, lineIndex) =>
    pointImportances(line.map(project)).flatMap((importance, point) =>
      point === 0 || point === line.length - 1
        ? []
        : [{ line: lineIndex, point, importance }],
    ),
  );
}

function byImportance(left: Candidate, right: Candidate): number {
  return (
    right.importance - left.importance ||
    left.line - right.line ||
    left.point - right.point
  );
}

export function simplifiedLines(
  lines: readonly TrackLine[],
  maximumPoints: number = TRACK_POINTS_MAX,
): readonly TrackLine[] {
  const drawable = lines.filter((line) => line.length >= LINE_MIN_POINTS);
  const total = drawable.reduce((sum, line) => sum + line.length, 0);
  if (total <= maximumPoints) {
    return drawable;
  }
  const kept = longestLines(
    drawable,
    Math.floor(maximumPoints / LINE_MIN_POINTS),
  );
  const budget = maximumPoints - kept.length * LINE_MIN_POINTS;
  const chosen = new Set(
    interiorCandidates(kept)
      .sort(byImportance)
      .slice(0, budget)
      .map(
        (candidate) => `${String(candidate.line)}:${String(candidate.point)}`,
      ),
  );
  return kept.map((line, lineIndex) =>
    line.filter(
      (_, point: number) =>
        point === 0 ||
        point === line.length - 1 ||
        chosen.has(`${String(lineIndex)}:${String(point)}`),
    ),
  );
}

export function pointCount(lines: readonly (readonly Coordinates[])[]): number {
  return lines.reduce((sum, line) => sum + line.length, 0);
}
