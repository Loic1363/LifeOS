import { studioSizesPx } from "../../style";
import type { DotMark } from "./chart-marks";

const total = (values: readonly number[]): number =>
  values.reduce((sum, value) => sum + value, 0);

const LEAST_LIMIT_AS_COLUMN = 3;
const ROWS_WITHOUT_LIMIT = 7;

export function fullColumnOf(limit: number | undefined): number {
  return limit !== undefined && limit >= LEAST_LIMIT_AS_COLUMN
    ? limit
    : ROWS_WITHOUT_LIMIT;
}

export function dotsOf(
  value: number,
  limit: number | undefined,
): readonly DotMark[] {
  return Array.from(
    { length: Math.max(value, fullColumnOf(limit)) },
    (_, index) =>
      index >= value
        ? "dot-empty"
        : limit !== undefined && index >= limit
          ? "dot-over"
          : "dot-drink",
  );
}

export interface DotLayout {
  readonly pitch: number;
  readonly slots: readonly number[];
  readonly centers: readonly number[];
}

export interface DotSpace {
  readonly width: number;
  readonly gap: number;
  readonly leastSlot: number;
  readonly largestPitch?: number;
  readonly height?: number;
}

export function dotLayoutOf(
  values: readonly number[],
  limit: number | undefined,
  {
    width,
    gap,
    leastSlot,
    largestPitch = studioSizesPx.dotPitch,
    height = studioSizesPx.dots,
  }: DotSpace,
): DotLayout {
  const rows = fullColumnOf(limit);
  const stacks = values.map((value) => Math.max(1, Math.ceil(value / rows)));
  const room = width - gap * Math.max(0, values.length - 1);
  const neededAt = (pitch: number): number =>
    total(stacks.map((count) => Math.max(leastSlot, count * pitch)));
  let pitch = Math.max(1, Math.floor(Math.min(largestPitch, height / rows)));
  while (pitch > 1 && neededAt(pitch) > room) {
    pitch -= 1;
  }
  const spare =
    Math.max(0, room - neededAt(pitch)) / Math.max(1, stacks.length);
  const slots = stacks.map(
    (count) => Math.max(leastSlot, count * pitch) + spare,
  );
  return {
    pitch,
    slots,
    centers: slots.map(
      (slot, index) => total(slots.slice(0, index)) + index * gap + slot / 2,
    ),
  };
}
