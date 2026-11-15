export type Point = readonly [number, number];

const DEGREES_PER_RADIAN = 180 / Math.PI;
const COORDINATE_DECIMALS = 100;
const REACH_MARGIN = 0.01;

export function radians(degrees: number): number {
  return degrees / DEGREES_PER_RADIAN;
}

export function degrees(angle: number): number {
  return angle * DEGREES_PER_RADIAN;
}

export function upward(degreesFromVertical: number): Point {
  const angle = radians(degreesFromVertical);
  return [Math.sin(angle), -Math.cos(angle)];
}

export function downward(degreesFromVertical: number): Point {
  const angle = radians(degreesFromVertical);
  return [-Math.sin(angle), Math.cos(angle)];
}

export function rotationOfDownward(x: number, y: number): number {
  return degrees(Math.atan2(-x, y));
}

export function rotationOfUpward(x: number, y: number): number {
  return degrees(Math.atan2(x, -y));
}

export function moved(from: Point, direction: Point, distance = 1): Point {
  return [from[0] + direction[0] * distance, from[1] + direction[1] * distance];
}

export function between(from: Point, to: Point): Point {
  return [to[0] - from[0], to[1] - from[1]];
}

export function distance(from: Point, to: Point): number {
  return Math.hypot(to[0] - from[0], to[1] - from[1]);
}

export function dot(left: Point, right: Point): number {
  return left[0] * right[0] + left[1] * right[1];
}

export function mix(from: number, to: number, share: number): number {
  return from + (to - from) * share;
}

export function mixPoints(from: Point, to: Point, share: number): Point {
  return [mix(from[0], to[0], share), mix(from[1], to[1], share)];
}

export function easeInOut(share: number): number {
  const bounded = Math.min(1, Math.max(0, share));
  return (1 - Math.cos(Math.PI * bounded)) / 2;
}

export interface TwoBoneSolution {
  readonly first: number;
  readonly second: number;
  readonly joint: Point;
}

export function solveTwoBones(
  root: Point,
  target: Point,
  firstLength: number,
  secondLength: number,
  choose: (candidate: Point, other: Point) => boolean,
): TwoBoneSolution {
  const [dx, dy] = between(root, target);
  const reach = Math.min(
    Math.max(
      Math.hypot(dx, dy),
      Math.abs(firstLength - secondLength) + REACH_MARGIN,
    ),
    firstLength + secondLength - REACH_MARGIN,
  );
  const heading = Math.atan2(dy, dx);
  const opening = Math.acos(
    (firstLength * firstLength + reach * reach - secondLength * secondLength) /
      (2 * firstLength * reach),
  );
  const candidateAt = (side: number): Point => [
    root[0] + firstLength * Math.cos(heading + side * opening),
    root[1] + firstLength * Math.sin(heading + side * opening),
  ];
  const one = candidateAt(1);
  const two = candidateAt(-1);
  const joint = choose(one, two) ? one : two;
  const reached: Point = [
    root[0] + reach * Math.cos(heading),
    root[1] + reach * Math.sin(heading),
  ];
  return {
    first: rotationOfDownward(joint[0] - root[0], joint[1] - root[1]),
    second: rotationOfDownward(reached[0] - joint[0], reached[1] - joint[1]),
    joint,
  };
}

export function formatNumber(value: number): string {
  const text = (
    Math.round(value * COORDINATE_DECIMALS) / COORDINATE_DECIMALS
  ).toString();
  return text === "-0" ? "0" : text;
}
