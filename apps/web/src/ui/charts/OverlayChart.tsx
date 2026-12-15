import { useId, type ReactElement } from "react";
import { formatLongDate } from "../../style";
import styles from "./OverlayChart.module.css";
import {
  overlayModel,
  type LinePattern,
  type OverlayArea,
  type OverlayModel,
  type OverlaySeries,
} from "./overlay-model";
import { useActivePoint } from "./use-active-point";
import { useChartStyle } from "./use-chart-style";
import { useChartWidth } from "./use-chart-width";
import { useInsideViewport } from "./use-inside-viewport";

export const NO_VALUE_THAT_DAY = "No value";
export const DAY_VALUE_HEADING = "That day";
export const WEEK_AVERAGE_HEADING = "7-day average";

export interface OverlayChartProps {
  title: string;
  summary: string;
  emptyMessage: string;
  series: readonly OverlaySeries[];
  days: readonly Date[];
}

export interface SeriesSwatchProps {
  area: OverlayArea;
  pattern: LinePattern;
}

export function SeriesSwatch({
  area,
  pattern,
}: SeriesSwatchProps): ReactElement {
  return (
    <svg
      className={styles["swatch"]}
      data-area={area}
      data-pattern={pattern}
      aria-hidden="true"
    >
      <line className={styles["line"]} x1="0" x2="100%" y1="50%" y2="50%" />
    </svg>
  );
}

function valueAt(
  values: readonly (number | null)[],
  index: number,
  formatValue: (value: number) => string,
): string {
  const value = values[index] ?? null;
  return value === null ? NO_VALUE_THAT_DAY : formatValue(value);
}

function readingText(
  series: readonly OverlaySeries[],
  days: readonly Date[],
  index: number,
): string | undefined {
  const day = days[index];
  if (day === undefined) {
    return undefined;
  }
  const readings = series.map(({ label, values, averages, formatValue }) => {
    const average =
      averages === null
        ? ""
        : `, ${WEEK_AVERAGE_HEADING} ${valueAt(averages, index, formatValue)}`;
    return `${label} ${valueAt(values, index, formatValue)}${average}`;
  });
  return `${formatLongDate(day)}: ${readings.join("; ")}`;
}

interface TooltipProps {
  series: readonly OverlaySeries[];
  day: Date;
  index: number;
  x: number;
}

function Tooltip({ series, day, index, x }: TooltipProps): ReactElement {
  const panel = useInsideViewport<HTMLDivElement>(true);
  const averaged = series.some((each) => each.averages !== null);
  return (
    <div
      ref={panel}
      key={index}
      className={styles["tooltip"]}
      data-averaged={averaged}
      style={{ left: x }}
      aria-hidden="true"
    >
      <span className={styles["tooltipDay"]}>{formatLongDate(day)}</span>
      {averaged && (
        <>
          <span className={styles["tooltipHeading"]}>{DAY_VALUE_HEADING}</span>
          <span className={styles["tooltipHeading"]}>
            {WEEK_AVERAGE_HEADING}
          </span>
        </>
      )}
      {series.map(({ key, label, area, pattern, ...each }) => (
        <span key={key} className={styles["tooltipRow"]}>
          <span className={styles["tooltipName"]}>
            <SeriesSwatch area={area} pattern={pattern} />
            {label}
          </span>
          <span className={styles["tooltipValue"]}>
            {valueAt(each.values, index, each.formatValue)}
          </span>
          {averaged && (
            <span className={styles["tooltipAverage"]}>
              {each.averages === null
                ? ""
                : valueAt(each.averages, index, each.formatValue)}
            </span>
          )}
        </span>
      ))}
    </div>
  );
}

interface PlotProps {
  model: OverlayModel;
  title: string;
  summaryId: string;
  series: readonly OverlaySeries[];
  days: readonly Date[];
}

function Plot({
  model,
  title,
  summaryId,
  series,
  days,
}: PlotProps): ReactElement {
  const { metrics } = useChartStyle();
  const { index, reader } = useActivePoint(model.positions);
  const { box } = model;
  const x = index === null ? undefined : model.positions[index];
  const day = index === null ? undefined : days[index];
  return (
    <>
      <svg className={styles["canvas"]} aria-hidden="true">
        {model.guides.map((y) => (
          <line
            key={y}
            className={styles["gridline"]}
            x1={box.left}
            x2={box.right}
            y1={y}
            y2={y}
          />
        ))}
        {model.timeTicks.map((tick) => (
          <text
            key={tick.date.toISOString()}
            className={styles["tick"]}
            x={tick.x}
            y={box.outerHeight - metrics.labelGap}
          >
            {tick.label}
          </text>
        ))}
        {x !== undefined && (
          <line
            className={styles["guide"]}
            x1={x}
            x2={x}
            y1={box.top}
            y2={box.bottom}
          />
        )}
        {model.lines.map((line) => (
          <g
            key={line.key}
            className={styles["series"]}
            data-part="series"
            data-series={line.key}
            data-area={line.area}
            data-pattern={line.pattern}
          >
            {line.paths.map((path) => (
              <path key={path} className={styles["line"]} d={path} />
            ))}
            {line.dots.map((dot) => (
              <circle
                key={dot.x}
                className={styles["dot"]}
                cx={dot.x}
                cy={dot.y}
                r={metrics.dotRadius}
              />
            ))}
            {index !== null && typeof line.heights[index] === "number" && (
              <circle
                className={styles["point"]}
                data-part="point"
                cx={x}
                cy={line.heights[index]}
                r={metrics.markerRadius}
              />
            )}
          </g>
        ))}
      </svg>
      {index !== null && x !== undefined && day !== undefined && (
        <Tooltip key={index} series={series} day={day} index={index} x={x} />
      )}
      <div
        className={styles["reader"]}
        aria-label={`${title}, day by day`}
        aria-describedby={summaryId}
        aria-valuetext={readingText(series, days, index ?? days.length - 1)}
        {...reader}
      />
    </>
  );
}

export function OverlayChart({
  title,
  summary,
  emptyMessage,
  series,
  days,
}: OverlayChartProps): ReactElement {
  const style = useChartStyle();
  const [plot, width] = useChartWidth();
  const summaryId = useId();
  const model = overlayModel({ series, days, width, style });
  return (
    <figure className={styles["chart"]} aria-label={title}>
      <p id={summaryId} className={styles["summary"]}>
        {summary}
      </p>
      <div ref={plot} className={styles["plot"]}>
        {model === null ? (
          <p className={styles["empty"]}>{emptyMessage}</p>
        ) : (
          <Plot
            model={model}
            title={title}
            summaryId={summaryId}
            series={series}
            days={days}
          />
        )}
      </div>
    </figure>
  );
}
