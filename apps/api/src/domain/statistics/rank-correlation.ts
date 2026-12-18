import { RESEMBLANCE_DAYS } from "./statistics-thresholds.js";

export type Vector = readonly number[];

const NEGLIGIBLE_LENGTH = 1e-6;

function dot(first: Vector, second: Vector): number {
  return first.reduce(
    (total, value, index) => total + value * (second[index] ?? 0),
    0,
  );
}

function without(vector: Vector, direction: Vector): Vector {
  const share = dot(vector, direction);
  return vector.map((value, index) => value - share * (direction[index] ?? 0));
}

export function averageRanks(values: Vector): Vector {
  const order = values
    .map((value, index) => ({ value, index }))
    .sort((left, right) => left.value - right.value);
  const ranks = Array.from<number>({ length: values.length }).fill(0);
  let start = 0;
  while (start < order.length) {
    let end = start;
    while (order[end + 1]?.value === order[start]?.value) {
      end += 1;
    }
    for (const { index } of order.slice(start, end + 1)) {
      ranks[index] = (start + end) / 2;
    }
    start = end + 1;
  }
  return ranks;
}

export function independentDirections(
  columns: readonly Vector[],
): readonly Vector[] {
  return columns.reduce<readonly Vector[]>((directions, column) => {
    const rest = directions.reduce(without, column);
    const length = Math.sqrt(dot(rest, rest));
    return length < NEGLIGIBLE_LENGTH
      ? directions
      : [...directions, rest.map((value) => value / length)];
  }, []);
}

export function residualsOf(
  values: Vector,
  directions: readonly Vector[],
): Vector {
  return directions.reduce(without, values);
}

export function cosineOf(first: Vector, second: Vector): number {
  const scale = Math.sqrt(dot(first, first) * dot(second, second));
  return scale < NEGLIGIBLE_LENGTH
    ? 0
    : Math.min(1, Math.max(-1, dot(first, second) / scale));
}

export function resemblanceAfter(
  residuals: Vector,
  positions: readonly number[],
  days: number,
): number {
  const byPosition = new Map(
    positions.map((position, index) => [position, residuals[index] ?? 0]),
  );
  const together = positions.reduce(
    (total, position, index) =>
      total + (residuals[index] ?? 0) * (byPosition.get(position + days) ?? 0),
    0,
  );
  const scale = dot(residuals, residuals);
  return scale < NEGLIGIBLE_LENGTH ? 0 : together / scale;
}

export function independentDays(
  first: Vector,
  second: Vector,
  positions: readonly number[],
): number {
  const days = positions.length;
  let inflation = 1;
  for (let gap = 1; gap <= RESEMBLANCE_DAYS; gap += 1) {
    inflation +=
      2 *
      (1 - gap / days) *
      resemblanceAfter(first, positions, gap) *
      resemblanceAfter(second, positions, gap);
  }
  return days / Math.max(1, inflation);
}
