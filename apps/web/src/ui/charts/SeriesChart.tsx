import { memo, useId, useMemo, type ReactElement } from "react";
import { panelSideOf, type BoardSpan } from "./BoardChart";
import {
  dayPointing,
  usePointedDay,
  useDayCursor,
  type DayCursor,
} from "./day-cursor";
import { readingWithAverage, valueAt } from "./day-readings";
import { slotHeading, type SlotStep } from "./day-slots";
import { DayPanel, type PanelReading, type PanelTotal } from "./DayPanel";
import shared from "./OverlayChart.module.css";
import {
  seriesChartModel,
  type ChartedSeries,
  type SeriesChartKind,
  type SeriesChartModel,
} from "./series-chart-model";
import styles from "./SeriesChart.module.css";
import { SeriesSwatch } from "./SeriesSwatch";
import { StrengthSwatch } from "./StrengthSwatch";
import { pointReader } from "./use-active-point";
import { useChartStyle } from "./use-chart-style";
import { useChartWidth } from "./use-chart-width";
import type { Wording } from "../../style";
import { useWording } from "../wording/WordingProvider";

export const MISSING_TOTAL = "Missing";

export interface SeriesChartProps {
  title: string;
  summary: string;
  emptyMessage: string;
  kind: SeriesChartKind;
  series: readonly ChartedSeries[];
  days: readonly Date[];
  sharesScale: boolean;
  totalLabel: string;
  span: BoardSpan;
  noteAt: (step: SlotStep) => string;
}

export function isDrawnAsBars(kind: SeriesChartKind): boolean {
  return kind === "bars" || kind === "stackedBars";
}

export interface ChartSwatchProps {
  kind: SeriesChartKind;
  series: Pick<ChartedSeries, "area" | "pattern" | "strength">;
}

export function ChartSwatch({
  kind,
  series: { area, pattern, strength },
}: ChartSwatchProps): ReactElement {
  return isDrawnAsBars(kind) ? (
    <StrengthSwatch area={area} strength={strength} />
  ) : (
    <SeriesSwatch area={area} pattern={pattern} />
  );
}

const Marks = memo(function Marks({
  model,
}: {
  model: SeriesChartModel;
}): ReactElement {
  const { metrics } = useChartStyle();
  const { box } = model;
  return (
    <svg className={styles["marks"]} data-part="marks" aria-hidden="true">
      {model.guides.map((y) => (
        <line
          key={y}
          className={shared["gridline"]}
          x1={box.left}
          x2={box.right}
          y1={y}
          y2={y}
        />
      ))}
      {model.valueTicks.map(({ label, y }) => (
        <text
          key={y}
          className={styles["valueTick"]}
          data-part="value-tick"
          x={box.left - metrics.labelGap}
          y={y}
        >
          {label}
        </text>
      ))}
      {model.timeTicks.map(({ key, x, label }) => (
        <text
          key={key}
          className={shared["tick"]}
          x={x}
          y={box.outerHeight - metrics.labelGap}
        >
          {label}
        </text>
      ))}
      {model.fills.map(({ key, area, path }) => (
        <g key={key} className={shared["series"]} data-area={area}>
          <path className={shared["fill"]} data-part="fill" d={path} />
        </g>
      ))}
      {model.lines.map((line) => (
        <g
          key={line.key}
          className={shared["series"]}
          data-part="series"
          data-series={line.key}
          data-area={line.area}
          data-pattern={line.pattern}
        >
          {line.paths.map((path) => (
            <path key={path} className={shared["line"]} d={path} />
          ))}
          {line.dots.map((dot) => (
            <circle
              key={dot.x}
              className={shared["dot"]}
              cx={dot.x}
              cy={dot.y}
              r={metrics.dotRadius}
            />
          ))}
        </g>
      ))}
      {model.bars.map((bar) => (
        <g key={bar.key} data-area={bar.area} data-strength={bar.strength}>
          <rect
            className={styles["bar"]}
            data-part="bar"
            data-series={bar.series}
            x={bar.x}
            y={bar.y}
            width={bar.width}
            height={bar.height}
          />
        </g>
      ))}
    </svg>
  );
});

function PointedSlot({
  model,
  cursor,
}: {
  model: SeriesChartModel;
  cursor: DayCursor;
}): ReactElement | null {
  const { metrics } = useChartStyle();
  const index = usePointedDay(cursor, model.positions.length);
  const x = index === null ? undefined : model.positions[index];
  if (index === null || x === undefined) {
    return null;
  }
  const lineEnd = Math.min(
    model.box.bottom,
    ...model.bars.filter(({ slot }) => slot === index).map(({ y }) => y),
  );
  return (
    <svg className={styles["pointed"]} aria-hidden="true">
      <line
        className={shared["guide"]}
        data-part="day-line"
        x1={x}
        x2={x}
        y1={model.box.top}
        y2={lineEnd}
      />
      {model.lines.map((line) => {
        const height = line.heights[index] ?? null;
        return (
          height !== null && (
            <g
              key={line.key}
              className={shared["series"]}
              data-area={line.area}
            >
              <circle
                className={shared["point"]}
                data-part="point"
                cx={x}
                cy={height}
                r={metrics.markerRadius}
              />
            </g>
          )
        );
      })}
    </svg>
  );
}

function totalAt(
  { totals }: SeriesChartModel,
  index: number,
  label: string,
  series: readonly ChartedSeries[],
): PanelTotal | null {
  const [first] = series;
  if (totals === null || first === undefined) {
    return null;
  }
  const total = totals[index] ?? null;
  return {
    label,
    value: total === null ? MISSING_TOTAL : first.formatValue(total),
  };
}

function readingsAt(
  model: SeriesChartModel,
  index: number,
  kind: SeriesChartKind,
  series: readonly ChartedSeries[],
  wording: Wording,
): readonly PanelReading[] {
  return series.map((each, place) => ({
    key: each.key,
    label: each.label,
    swatch: <ChartSwatch kind={kind} series={each} />,
    value: valueAt(
      model.slotValues[place] ?? [],
      index,
      each.formatValue,
      wording,
    ),
    average:
      isDrawnAsBars(kind) || each.averages === null
        ? null
        : valueAt(each.averages, index, each.formatValue, wording),
  }));
}

function spokenReading(
  heading: string,
  readings: readonly PanelReading[],
  total: PanelTotal | null,
  wording: Wording,
): string {
  const words = wording.messages.charts;
  const spoken = readings.map(({ label, value, average }) =>
    readingWithAverage(`${label} ${value}`, average, wording),
  );
  return words.reading(
    heading,
    words.readings([
      ...spoken,
      ...(total === null ? [] : [`${total.label} ${total.value}`]),
    ]),
  );
}

interface ReadingProps extends Pick<
  SeriesChartProps,
  "title" | "kind" | "series" | "totalLabel" | "span"
> {
  model: SeriesChartModel;
  summaryId: string;
  cursor: DayCursor;
}

function SlotReading({
  model,
  title,
  summaryId,
  kind,
  series,
  totalLabel,
  span,
  cursor,
}: ReadingProps): ReactElement {
  const wording = useWording();
  const { positions, slots, step } = model;
  const index = usePointedDay(cursor, positions.length);
  const read = index ?? positions.length - 1;
  const slot = slots[read];
  const heading =
    slot === undefined
      ? wording.messages.charts.noValue
      : slotHeading(slot, step, wording);
  const readings = readingsAt(model, read, kind, series, wording);
  const total = totalAt(model, read, totalLabel, series);
  const x = index === null ? undefined : positions[index];
  return (
    <>
      {x !== undefined && (
        <DayPanel
          heading={heading}
          readings={readings}
          total={total}
          x={x}
          side={panelSideOf(model, x, span)}
        />
      )}
      <div
        className={shared["reader"]}
        aria-label={wording.messages.charts.stepByStep[step](title)}
        aria-describedby={summaryId}
        aria-valuetext={spokenReading(heading, readings, total, wording)}
        {...pointReader({ positions, index, choose: cursor.point })}
        {...dayPointing(cursor, positions)}
      />
    </>
  );
}

export function SeriesChart({
  title,
  summary,
  emptyMessage,
  kind,
  series,
  days,
  sharesScale,
  totalLabel,
  span,
  noteAt,
}: SeriesChartProps): ReactElement {
  const style = useChartStyle();
  const cursor = useDayCursor();
  const [plot, width] = useChartWidth();
  const summaryId = useId();
  const model = useMemo(
    () => seriesChartModel({ kind, series, days, sharesScale, width, style }),
    [kind, series, days, sharesScale, width, style],
  );
  const pointed = model !== null && (
    <PointedSlot model={model} cursor={cursor} />
  );
  return (
    <figure
      className={shared["chart"]}
      aria-label={title}
      data-kind={kind}
      data-step={model?.step}
    >
      <p id={summaryId} className={shared["summary"]}>
        {summary}
      </p>
      <div ref={plot} className={styles["plot"]}>
        {model === null ? (
          <p className={shared["empty"]}>{emptyMessage}</p>
        ) : (
          <>
            {isDrawnAsBars(kind) && pointed}
            <Marks model={model} />
            {!isDrawnAsBars(kind) && pointed}
            <SlotReading
              model={model}
              title={title}
              summaryId={summaryId}
              kind={kind}
              series={series}
              totalLabel={totalLabel}
              span={span}
              cursor={cursor}
            />
          </>
        )}
      </div>
      <p className={styles["note"]}>
        {model === null ? "" : noteAt(model.step)}
      </p>
    </figure>
  );
}
