import { area } from "d3-shape";
import { boardBoxOf } from "./board-model";
import {
  DEFAULT_CHART_STYLE,
  timeScaleOf,
  valueScaleOf,
  valueTicksOf,
  type ChartStyle,
  type PlotBox,
  type ValueTick,
} from "./chart-geometry";
import {
  SLOT_STEPS,
  averagesOver,
  slotLabel,
  slotsOf,
  type DaySlot,
  type SlotStep,
} from "./day-slots";
import {
  CURVES,
  dayTicksOf,
  drawnValues,
  joinedRuns,
  overlayLine,
  overlayModel,
  pointsAt,
  type IndexedPoint,
  type OverlayArea,
  type OverlayLine,
  type OverlaySeries,
} from "./overlay-model";

export const SERIES_STRENGTHS = ["first", "second", "third", "fourth"] as const;

export type SeriesStrength = (typeof SERIES_STRENGTHS)[number];
export type SeriesChartKind = "lines" | "area" | "bars" | "stackedBars";

export interface ChartedSeries extends OverlaySeries {
  readonly strength: SeriesStrength;
  readonly tickUnit: number;
  readonly highestPossible: number | null;
  readonly formatTick: (value: number) => string;
}

export interface LabelledValue extends ValueTick {
  readonly label: string;
}

export interface LabelledTime {
  readonly key: string;
  readonly x: number;
  readonly label: string;
}

export interface SeriesFill {
  readonly key: string;
  readonly area: OverlayArea;
  readonly path: string;
}

export interface SeriesBar {
  readonly key: string;
  readonly slot: number;
  readonly series: string;
  readonly area: OverlayArea;
  readonly strength: SeriesStrength;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface SeriesChartModel {
  readonly box: PlotBox;
  readonly step: SlotStep;
  readonly slots: readonly DaySlot[];
  readonly positions: readonly number[];
  readonly guides: readonly number[];
  readonly valueTicks: readonly LabelledValue[];
  readonly timeTicks: readonly LabelledTime[];
  readonly lines: readonly OverlayLine[];
  readonly fills: readonly SeriesFill[];
  readonly bars: readonly SeriesBar[];
  readonly slotValues: readonly (readonly (number | null)[])[];
  readonly totals: readonly (number | null)[] | null;
}

export interface SeriesChartInput {
  readonly kind: SeriesChartKind;
  readonly series: readonly ChartedSeries[];
  readonly days: readonly Date[];
  readonly sharesScale: boolean;
  readonly width: number;
  readonly style?: ChartStyle;
}

interface ValueAxis {
  readonly heightOf: (value: number) => number;
  readonly ticks: readonly LabelledValue[];
}

type Values = readonly (number | null)[];

const NO_JOINED_GAP = 0;

function present(values: Values): readonly number[] {
  return values.filter((value) => value !== null);
}

function valueAxisOf(
  values: readonly number[],
  {
    tickUnit,
    highestPossible,
    formatTick,
  }: Pick<ChartedSeries, "tickUnit" | "highestPossible" | "formatTick">,
  fromZero: boolean,
  box: PlotBox,
  style: ChartStyle,
): ValueAxis {
  const scale = valueScaleOf(
    values.map((value) => value / tickUnit),
    box,
    fromZero,
    style,
  );
  const [bottom = 0, top = 1] = scale.domain();
  if (highestPossible !== null) {
    scale.domain([bottom, Math.min(top, highestPossible / tickUnit)]);
  }
  const ticks = valueTicksOf(scale, box, style).map(({ value, y }) => ({
    value: value * tickUnit,
    y,
    label: formatTick(value * tickUnit),
  }));
  return {
    heightOf: (value) => scale(value / tickUnit),
    ticks: ticks.filter(
      ({ label }, index) => label !== ticks[index - 1]?.label,
    ),
  };
}

function fillOf(
  line: OverlayLine,
  positions: readonly number[],
  { bottom }: PlotBox,
  { curve }: ChartStyle,
): SeriesFill {
  const pathOf = area<IndexedPoint>()
    .x((point) => point.x)
    .y0(bottom)
    .y1((point) => point.y)
    .curve(CURVES[curve]);
  return {
    key: line.key,
    area: line.area,
    path: joinedRuns(pointsAt(positions, line.heights), NO_JOINED_GAP)
      .filter((run) => run.length > 1)
      .map((run) => pathOf([...run]) ?? "")
      .join(""),
  };
}

function lineChartModel(
  { kind, series, days, width, sharesScale }: SeriesChartInput,
  box: PlotBox,
  style: ChartStyle,
): SeriesChartModel | null {
  const from = days[0];
  const to = days.at(-1);
  const [first] = series;
  const values = series.flatMap((each) => present(drawnValues(each)));
  if (
    from === undefined ||
    to === undefined ||
    first === undefined ||
    values.length === 0
  ) {
    return null;
  }
  const x = timeScaleOf({ from, to }, box);
  const positions = days.map((day) => x(day));
  const shared = {
    box,
    step: "day",
    slots: slotsOf(days, "day"),
    positions,
    timeTicks: dayTicksOf(x, box, style.metrics.tickSpacing).map((tick) => ({
      key: tick.date.toISOString(),
      x: tick.x,
      label: tick.label,
    })),
    bars: [],
    slotValues: series.map((each) => each.values),
    totals: null,
  } as const;
  if (!sharesScale) {
    const model = overlayModel({
      series,
      days,
      width,
      style,
      box,
      longestJoinedGap: NO_JOINED_GAP,
    });
    return model === null
      ? null
      : {
          ...shared,
          guides: model.guides,
          valueTicks: [],
          lines: model.lines,
          fills: [],
        };
  }
  const axis = valueAxisOf(values, first, kind === "area", box, style);
  const lines = series.map((each) =>
    overlayLine({
      series: each,
      positions,
      heights: drawnValues(each).map((value) =>
        value === null ? null : axis.heightOf(value),
      ),
      longestJoinedGap: NO_JOINED_GAP,
      curve: style.curve,
    }),
  );
  return {
    ...shared,
    guides: axis.ticks.map(({ y }) => y),
    valueTicks: axis.ticks,
    lines,
    fills:
      kind === "area"
        ? lines.map((line) => fillOf(line, positions, box, style))
        : [],
  };
}

export function withEveryPart(
  series: readonly Pick<OverlaySeries, "values">[],
): readonly Values[] {
  return series.map(({ values }) =>
    values.map((value, day) =>
      series.every((each) => (each.values[day] ?? null) !== null)
        ? value
        : null,
    ),
  );
}

function barWidthIn(
  slotCount: number,
  barsPerSlot: number,
  box: PlotBox,
  { metrics, proportions }: ChartStyle,
): number {
  const room = (box.width / slotCount) * (1 - proportions.barGap);
  return Math.min(metrics.barMax, room / barsPerSlot);
}

function stepFitting(
  days: readonly Date[],
  barsPerSlot: number,
  box: PlotBox,
  style: ChartStyle,
): SlotStep {
  return (
    SLOT_STEPS.find(
      (step) =>
        barWidthIn(slotsOf(days, step).length, barsPerSlot, box, style) >=
        style.metrics.barMin,
    ) ?? "month"
  );
}

function slotTicksOf(
  slots: readonly DaySlot[],
  positions: readonly number[],
  step: SlotStep,
  box: PlotBox,
  { metrics }: ChartStyle,
): readonly LabelledTime[] {
  const every = Math.max(
    1,
    Math.ceil(metrics.tickSpacing / (box.width / slots.length)),
  );
  const first = Math.min(Math.floor(every / 2), slots.length - 1);
  return slots.flatMap((slot, index) =>
    (index - first) % every === 0
      ? [
          {
            key: slot.from.toISOString(),
            x: positions[index] ?? box.left,
            label: slotLabel(slot, step, index === first),
          },
        ]
      : [],
  );
}

function sumOf(values: readonly (number | null)[]): number | null {
  return values.reduce<number | null>(
    (sum, value) => (sum === null || value === null ? null : sum + value),
    0,
  );
}

function barChartModel(
  { kind, series, days }: SeriesChartInput,
  box: PlotBox,
  style: ChartStyle,
): SeriesChartModel | null {
  const [first] = series;
  if (first === undefined || days.length === 0) {
    return null;
  }
  const stacked = kind === "stackedBars";
  const barsPerSlot = stacked ? 1 : series.length;
  const step = stepFitting(days, barsPerSlot, box, style);
  const slots = slotsOf(days, step);
  const daily = stacked
    ? withEveryPart(series)
    : series.map((each) => each.values);
  const drawn = daily.map((values) => averagesOver(values, slots));
  const totals = stacked
    ? slots.map((_, slot) => sumOf(drawn.map((values) => values[slot] ?? null)))
    : null;
  const heights = present(totals ?? drawn.flat());
  if (heights.length === 0) {
    return null;
  }
  const axis = valueAxisOf(heights, first, true, box, style);
  const slotWidth = box.width / slots.length;
  const positions = slots.map((_, slot) => box.left + slotWidth * (slot + 0.5));
  const width = barWidthIn(slots.length, barsPerSlot, box, style);
  const { segmentGap } = style.metrics;
  const bars = slots.flatMap((slot, position) => {
    const left = (positions[position] ?? 0) - (width * barsPerSlot) / 2;
    let below = 0;
    return series.flatMap((each, place) => {
      const value = drawn[place]?.[position] ?? null;
      if (value === null) {
        return [];
      }
      const base = stacked ? below : 0;
      below = base + value;
      const top = axis.heightOf(base + value);
      const full = axis.heightOf(base) - top;
      const height = stacked
        ? Math.max(0, full - (base > 0 ? segmentGap : 0))
        : Math.max(segmentGap, full);
      return [
        {
          key: `${each.key}-${String(slot.first)}`,
          slot: position,
          series: each.key,
          area: each.area,
          strength: each.strength,
          x: left + (stacked ? 0 : width * place),
          y: stacked ? top : axis.heightOf(base) - height,
          width,
          height,
        },
      ];
    });
  });
  return {
    box,
    step,
    slots,
    positions,
    guides: axis.ticks.map(({ y }) => y),
    valueTicks: axis.ticks,
    timeTicks: slotTicksOf(slots, positions, step, box, style),
    lines: [],
    fills: [],
    bars,
    slotValues: step === "day" ? series.map((each) => each.values) : drawn,
    totals,
  };
}

export function seriesChartModel(
  input: SeriesChartInput,
): SeriesChartModel | null {
  const style = input.style ?? DEFAULT_CHART_STYLE;
  const box = boardBoxOf({
    outerWidth: input.width,
    outerHeight: style.metrics.heightLg,
    dated: true,
    style,
  });
  return input.kind === "bars" || input.kind === "stackedBars"
    ? barChartModel(input, box, style)
    : lineChartModel(input, box, style);
}
