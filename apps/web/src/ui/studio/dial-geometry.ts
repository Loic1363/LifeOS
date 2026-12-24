import { studioTabsSizesPx } from "../../style";

export const MINUTES_PER_DAY = 1440;
const DEGREES = 360;
const HOURS = 24;
const LONG_EVERY = 6;
const LARGEST_SWEEP = 359.9;

export interface DialSpan {
  readonly from: number;
  readonly to: number;
}

export interface DialArc {
  readonly startAngle: number;
  readonly sweep: number;
}

export interface DialPoint {
  readonly x: number;
  readonly y: number;
}

export interface DialTick {
  readonly hour: number;
  readonly long: boolean;
  readonly from: DialPoint;
  readonly to: DialPoint;
}

export interface DialLabel {
  readonly hour: number;
  readonly at: DialPoint;
}

export interface DialGeometry {
  readonly size: number;
  readonly center: number;
  readonly ring: number;
  readonly ringWidth: number;
  readonly ticks: readonly DialTick[];
  readonly labels: readonly DialLabel[];
  readonly end: number;
}

export function minuteOfDay(minute: number): number {
  return ((minute % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

export function angleOfMinute(minute: number): number {
  return (minuteOfDay(minute) / MINUTES_PER_DAY) * DEGREES;
}

export function dialArcOf({ from, to }: DialSpan): DialArc {
  return {
    startAngle: angleOfMinute(from),
    sweep: Math.min(
      LARGEST_SWEEP,
      (Math.max(0, to - from) / MINUTES_PER_DAY) * DEGREES,
    ),
  };
}

export function pointAt(
  center: number,
  radius: number,
  angle: number,
): DialPoint {
  const radians = (angle * Math.PI) / (DEGREES / 2);
  return {
    x: center + radius * Math.sin(radians),
    y: center - radius * Math.cos(radians),
  };
}

const rounded = (value: number): string =>
  String(Math.round(value * 100) / 100);

export function arcPath(
  center: number,
  radius: number,
  { startAngle, sweep }: DialArc,
): string {
  const start = pointAt(center, radius, startAngle);
  const end = pointAt(center, radius, startAngle + sweep);
  const large = sweep > DEGREES / 2 ? 1 : 0;
  return [
    "M",
    rounded(start.x),
    rounded(start.y),
    "A",
    rounded(radius),
    rounded(radius),
    "0",
    String(large),
    "1",
    rounded(end.x),
    rounded(end.y),
  ].join(" ");
}

export function dialGeometry(sizes = studioTabsSizesPx): DialGeometry {
  const center = sizes.dial / 2;
  const ring = center - sizes.dialLabelGap * 2 - sizes.dialRing / 2;
  const tickOuter = ring - sizes.dialRing / 2 - sizes.dialTickGap;
  const labelRadius = ring + sizes.dialRing / 2 + sizes.dialLabelGap;
  const ticks = Array.from({ length: HOURS }, (_, hour): DialTick => {
    const angle = (hour / HOURS) * DEGREES;
    const long = hour % LONG_EVERY === 0;
    return {
      hour,
      long,
      from: pointAt(center, tickOuter, angle),
      to: pointAt(
        center,
        tickOuter - (long ? sizes.dialTickLong : sizes.dialTick),
        angle,
      ),
    };
  });
  const labels = ticks
    .filter(({ long }) => long)
    .map(({ hour }) => ({
      hour,
      at: pointAt(center, labelRadius, (hour / HOURS) * DEGREES),
    }));
  return {
    size: sizes.dial,
    center,
    ring,
    ringWidth: sizes.dialRing,
    ticks,
    labels,
    end: sizes.dialEnd,
  };
}
