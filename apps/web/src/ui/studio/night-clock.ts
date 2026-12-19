import type { StageName } from "./StudioBlock";

export interface NightStage {
  readonly stage: StageName;
  readonly seconds: number;
}

export interface NightSpan {
  readonly from: number;
  readonly to: number;
}

export interface NightBar {
  readonly key: string;
  readonly name: string;
  readonly title: string;
  readonly score: string;
  readonly asleep: string;
  readonly span: NightSpan | null;
  readonly withoutSpan: string;
  readonly stages: readonly NightStage[];
  readonly valueText: string;
  readonly current: boolean;
}

export interface ClockScale extends NightSpan {
  readonly hours: readonly number[];
}

const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
const HOUR_STEPS = [1, 2, 3, 4, 6] as const;
const WIDEST_STEP = 8;
const LEAST_STEP = 2;
const USUAL_NIGHT: NightSpan = { from: -120, to: 480 };

function stepOf(hours: number, width: number, labelWidth: number): number {
  const room = Math.max(1, Math.floor(width / labelWidth));
  return (
    HOUR_STEPS.find((step) => step >= LEAST_STEP && hours / step <= room) ??
    WIDEST_STEP
  );
}

export function clockScaleOf(
  nights: readonly Pick<NightBar, "span">[],
  width: number,
  labelWidth: number,
): ClockScale {
  const spans = nights.flatMap(({ span }) => (span === null ? [] : [span]));
  const drawn = spans.length === 0 ? [USUAL_NIGHT] : spans;
  const first = Math.floor(
    Math.min(...drawn.map(({ from }) => from)) / MINUTES_PER_HOUR,
  );
  const last = Math.ceil(
    Math.max(...drawn.map(({ to }) => to)) / MINUTES_PER_HOUR,
  );
  const step = stepOf(last - first, width, labelWidth);
  const hours: number[] = [];
  for (let hour = Math.ceil(first / step) * step; hour <= last; hour += step) {
    hours.push(hour);
  }
  return {
    from: first * MINUTES_PER_HOUR,
    to: last * MINUTES_PER_HOUR,
    hours,
  };
}

export function hourOfDay(hour: number): number {
  return ((hour % HOURS_PER_DAY) + HOURS_PER_DAY) % HOURS_PER_DAY;
}

export function placeOf(minutes: number, scale: NightSpan): number {
  return (minutes - scale.from) / (scale.to - scale.from);
}

export interface PlacedStage {
  readonly stage: StageName;
  readonly share: number;
}

export function stageSharesOf(
  stages: readonly NightStage[],
): readonly PlacedStage[] {
  const total = stages.reduce((sum, { seconds }) => sum + seconds, 0);
  return total <= 0
    ? []
    : stages
        .filter(({ seconds }) => seconds > 0)
        .map(({ stage, seconds }) => ({ stage, share: seconds / total }));
}
