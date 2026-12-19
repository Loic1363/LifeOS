import { useId, type ReactElement, type ReactNode } from "react";
import type { Wording } from "../../style";
import { EmptySurface } from "../EmptySurface/EmptySurface";
import { ChartAxes, ReferenceLine } from "./ChartAxes";
import { ChartFrame, ChartTooltip, type ChartInsight } from "./ChartFrame";
import {
  sameCalendarDay,
  type ChartSize,
  type TimeDomain,
} from "./chart-geometry";
import styles from "./charts.module.css";
import type { CorridorSide } from "./corridor-segments";
import {
  isSoftDate,
  lineChartModel,
  type ChartAnnotation,
  type ChartCursor,
  type ChartMarker,
  type ChartReference,
  type ChartStop,
  type LineChartBand,
  type LineChartModel,
  type LineSeries,
} from "./line-chart-model";
import { useActivePoint } from "./use-active-point";
import { useChartStyle } from "./use-chart-style";
import { useChartWidth } from "./use-chart-width";

export interface LineChartProps {
  title: string;
  summary: string;
  series: readonly LineSeries[];
  band?: LineChartBand;
  reference?: ChartReference;
  annotations?: readonly ChartAnnotation[];
  softDates?: readonly Date[];
  softNote?: string;
  markers?: readonly ChartMarker[];
  domain?: TimeDomain;
  cursor?: ChartCursor;
  markOutsideBand?: boolean;
  missingValueText?: string;
  size?: Exclude<ChartSize, "sm">;
  emptyMessage?: string;
  aside?: ReactNode;
  insight?: ChartInsight | undefined;
  markedDate?: Date | undefined;
  formatValue: (value: number) => string;
  formatDate?: (date: Date) => string;
  formatTick?: (value: number) => string;
}

interface PlotProps {
  model: LineChartModel;
  title: string;
  summaryId: string;
  reference: ChartReference | undefined;
  bandLabel: string | undefined;
  markedDate: Date | undefined;
  softDates: readonly Date[] | undefined;
  softNote: string | undefined;
  missingValueText: string;
  formatValue: (value: number) => string;
  formatDate: (date: Date) => string;
  formatTick: (value: number) => string;
}

function sideNote(
  side: CorridorSide | null,
  bandLabel: string | undefined,
  { messages }: Wording,
): string | undefined {
  return side === null || side === "inside" || bandLabel === undefined
    ? undefined
    : messages.charts[side](bandLabel);
}

function notesOf(notes: readonly (string | undefined)[]): string | undefined {
  const given = notes.filter((note) => note !== undefined);
  return given.length === 0 ? undefined : given.join(", ");
}

function stopText(
  stop: ChartStop,
  formatValue: (value: number) => string,
  missingValueText: string,
): string {
  return stop.value === null ? missingValueText : formatValue(stop.value);
}

function LinePlot({
  model,
  title,
  summaryId,
  reference,
  bandLabel,
  markedDate,
  softDates,
  softNote,
  missingValueText,
  formatValue,
  formatDate,
  formatTick,
}: PlotProps): ReactElement {
  const { metrics: chartMetricsPx, wording } = useChartStyle();
  const words = wording.messages.charts;
  const hatchId = useId();
  const clipId = useId();
  const { box, points, stops } = model;
  const { index, reader } = useActivePoint(stops.map((stop) => stop.x));
  const latest = points.at(-1);
  const marked =
    markedDate === undefined
      ? undefined
      : points.find((point) => sameCalendarDay(point.date, markedDate));
  const active = index === null ? undefined : stops[index];
  const read = active ?? stops.at(-1);
  const activeIsLatest =
    active !== undefined && active.date.getTime() === latest?.date.getTime();
  const readNote =
    read === undefined
      ? undefined
      : notesOf([
          read.value !== null && isSoftDate(softDates, read.date)
            ? softNote
            : undefined,
          sideNote(read.side, bandLabel, wording),
        ]);
  const step = chartMetricsPx.hatchStep;

  return (
    <>
      <svg
        className={styles["canvas"]}
        viewBox={`0 0 ${String(box.outerWidth)} ${String(box.outerHeight)}`}
        aria-hidden="true"
      >
        <defs>
          <pattern
            id={hatchId}
            width={step}
            height={step}
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect className={styles["bandGround"]} width={step} height={step} />
            <line className={styles["bandHatch"]} x1={0} x2={0} y2={step} />
          </pattern>
          <clipPath id={clipId}>
            <rect
              x={box.left}
              y={box.top}
              width={box.width}
              height={box.height}
            />
          </clipPath>
        </defs>
        <ChartAxes
          box={box}
          valueTicks={model.valueTicks}
          labels={model.timeTicks.map((tick) => ({
            key: tick.date.toISOString(),
            x: tick.x,
            label: tick.label,
          }))}
          formatTick={formatTick}
        />
        <g clipPath={`url(#${clipId})`}>
          {model.bandPath !== null && (
            <path
              data-part="band"
              d={model.bandPath}
              fill={`url(#${hatchId})`}
            />
          )}
          {[...model.lines].reverse().map((line) => (
            <path
              key={line.id}
              className={styles["line"]}
              data-part="line"
              data-tone={line.tone}
              data-dashed={line.dashed}
              data-outside={line.outside}
              d={line.path}
            />
          ))}
          {model.dots
            .filter((dot) => !isSoftDate(softDates, dot.date))
            .map((dot) => (
              <circle
                key={dot.date.toISOString()}
                className={styles["dot"]}
                data-part="dot"
                data-outside={
                  sideNote(
                    stops.find(
                      (stop) => stop.date.getTime() === dot.date.getTime(),
                    )?.side ?? null,
                    bandLabel,
                    wording,
                  ) !== undefined
                }
                cx={dot.x}
                cy={dot.y}
                r={chartMetricsPx.dotRadius}
              />
            ))}
          {model.softDots.map((dot) => (
            <circle
              key={dot.date.toISOString()}
              className={styles["softDot"]}
              data-part="soft-dot"
              cx={dot.x}
              cy={dot.y}
              r={chartMetricsPx.dotRadius}
            />
          ))}
        </g>
        {model.markers.map((marker) => (
          <g key={marker.label} data-part="start-marker">
            <line
              className={styles["startMarker"]}
              x1={marker.x}
              x2={marker.x}
              y1={box.top}
              y2={box.bottom}
            />
            <text
              className={styles["startMarkerLabel"]}
              data-align={marker.align}
              x={
                marker.x +
                (marker.align === "end" ? -1 : 1) * chartMetricsPx.labelGap
              }
              y={box.top + chartMetricsPx.labelGap * 2}
            >
              {marker.label}
            </text>
          </g>
        ))}
        {model.referenceY !== null && reference !== undefined && (
          <ReferenceLine
            box={box}
            y={model.referenceY}
            label={reference.label}
            align="start"
          />
        )}
        {model.annotations.map((annotation) => (
          <g key={annotation.label} data-part="annotation">
            <circle
              className={styles["annotation"]}
              cx={annotation.x}
              cy={annotation.y}
              r={chartMetricsPx.pointRadius}
            />
            <text
              className={styles["annotationLabel"]}
              data-align={annotation.align}
              x={
                annotation.x +
                (annotation.align === "end" ? -1 : 1) * chartMetricsPx.labelGap
              }
              y={annotation.y - chartMetricsPx.labelGap}
            >
              {annotation.label}
            </text>
          </g>
        ))}
        {marked !== undefined && (
          <circle
            className={styles["insightRing"]}
            data-part="insight-marker"
            cx={marked.x}
            cy={marked.y}
            r={chartMetricsPx.insightRing}
          />
        )}
        {latest !== undefined && (
          <g data-part="latest">
            <line
              className={styles["marker"]}
              x1={latest.x}
              x2={latest.x}
              y1={box.top}
              y2={box.bottom}
            />
            <circle
              className={styles["point"]}
              cx={latest.x}
              cy={latest.y}
              r={chartMetricsPx.markerRadius}
            />
          </g>
        )}
        {active !== undefined && !activeIsLatest && (
          <g data-part="active">
            <line
              className={styles["guide"]}
              x1={active.x}
              x2={active.x}
              y1={box.top}
              y2={box.bottom}
            />
            {active.value !== null && (
              <circle
                className={styles["point"]}
                cx={active.x}
                cy={active.y}
                r={chartMetricsPx.markerRadius}
              />
            )}
          </g>
        )}
      </svg>
      <div
        className={styles["reader"]}
        aria-label={words.pointByPoint(title)}
        aria-describedby={summaryId}
        aria-valuetext={
          read === undefined
            ? undefined
            : words.reading(
                formatDate(read.date),
                [
                  stopText(read, formatValue, missingValueText),
                  ...(readNote === undefined ? [] : [readNote.toLowerCase()]),
                ].join(", "),
              )
        }
        {...reader}
      />
      {active !== undefined && (
        <ChartTooltip
          lead={formatDate(active.date)}
          value={stopText(active, formatValue, missingValueText)}
          {...(readNote === undefined ? {} : { note: readNote })}
          x={active.x}
          y={active.y}
          plotWidth={box.outerWidth}
        />
      )}
    </>
  );
}

export function LineChart({
  title,
  summary,
  series,
  band,
  reference,
  annotations,
  softDates,
  softNote,
  markers,
  domain,
  cursor = "points",
  markOutsideBand = false,
  missingValueText,
  size = "lg",
  emptyMessage,
  aside,
  insight,
  markedDate,
  formatValue,
  formatDate,
  formatTick = String,
}: LineChartProps): ReactElement {
  const [plot, width] = useChartWidth();
  const style = useChartStyle();
  const { wording } = style;
  const words = wording.messages.charts;
  const model = lineChartModel({
    series,
    band,
    reference,
    annotations,
    softDates,
    markers,
    domain,
    cursor,
    markOutsideBand,
    width,
    size,
    style,
  });
  return (
    <ChartFrame title={title} summary={summary} insight={insight} aside={aside}>
      {(summaryId) => (
        <div ref={plot} className={styles["plot"]} data-size={size}>
          {model === null ? (
            <EmptySurface
              message={emptyMessage ?? words.notEnoughData}
              size={size}
            />
          ) : (
            <LinePlot
              model={model}
              title={title}
              summaryId={summaryId}
              reference={reference}
              bandLabel={band?.label}
              markedDate={markedDate}
              softDates={softDates}
              softNote={softNote}
              missingValueText={missingValueText ?? words.noValue}
              formatValue={formatValue}
              formatDate={formatDate ?? wording.formats.formatLongDate}
              formatTick={formatTick}
            />
          )}
        </div>
      )}
    </ChartFrame>
  );
}
