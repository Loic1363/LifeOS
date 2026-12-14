import {
  type Coordinates,
  roundedCoordinates,
  sameCoordinates,
} from "./coordinates.js";

export interface RoadPosition extends Coordinates {
  readonly at: Date;
  readonly trackId: number | null;
  readonly city: string | null;
  readonly country: string | null;
}

export type TrackLine = readonly Coordinates[];

export const LINE_GAP_SECONDS = 600;
export const LINE_MIN_POINTS = 2;

const MILLISECONDS_PER_SECOND = 1000;

function inTimeOrder(
  positions: readonly RoadPosition[],
): readonly RoadPosition[] {
  return [...positions].sort(
    (left, right) => left.at.getTime() - right.at.getTime(),
  );
}

function startsNewLine(previous: RoadPosition, current: RoadPosition): boolean {
  const gapSeconds =
    (current.at.getTime() - previous.at.getTime()) / MILLISECONDS_PER_SECOND;
  const changedTrack =
    previous.trackId !== null &&
    current.trackId !== null &&
    previous.trackId !== current.trackId;
  return gapSeconds > LINE_GAP_SECONDS || changedTrack;
}

function withoutRepeats(line: readonly Coordinates[]): TrackLine {
  return line.filter(
    (point, index) =>
      index === 0 || !sameCoordinates(point, line[index - 1] ?? point),
  );
}

export function trackLines(
  positions: readonly RoadPosition[],
): readonly TrackLine[] {
  const lines: Coordinates[][] = [];
  let previous: RoadPosition | null = null;
  for (const position of inTimeOrder(positions)) {
    const current = lines.at(-1);
    if (
      current === undefined ||
      previous === null ||
      startsNewLine(previous, position)
    ) {
      lines.push([roundedCoordinates(position)]);
    } else {
      current.push(roundedCoordinates(position));
    }
    previous = position;
  }
  return lines
    .map(withoutRepeats)
    .filter((line) => line.length >= LINE_MIN_POINTS);
}
