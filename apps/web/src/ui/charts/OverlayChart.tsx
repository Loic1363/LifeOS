import { useId, type ReactElement } from "react";
import styles from "./OverlayChart.module.css";
import { readingText, valueAt } from "./day-readings";
import {
  overlayModel,
  type OverlayModel,
  type OverlaySeries,
} from "./overlay-model";
import { SeriesSwatch } from "./SeriesSwatch";
import { useActivePoint } from "./use-active-point";
import { useChartStyle } from "./use-chart-style";
import { useChartWidth } from "./use-chart-width";
import { useInsideViewport } from "./use-inside-viewport";
import { useWording } from "../wording/WordingProvider";

export interface OverlayChartProps {
  title: string;
  summary: string;
  emptyMessage: string;
  series: readonly OverlaySeries[];
  days: readonly Date[];
}

interface TooltipProps {
  series: readonly OverlaySeries[];
  day: Date;
  index: number;
  x: number;
}

function Tooltip({ series, day, index, x }: TooltipProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.charts;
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
      <span className={styles["tooltipDay"]}>
        {wording.formats.formatLongDate(day)}
      </span>
      {averaged && (
        <>
          <span className={styles["tooltipHeading"]}>{words.thatDay}</span>
          <span className={styles["tooltipHeading"]}>{words.weekAverage}</span>
        </>
      )}
      {series.map(({ key, label, area, pattern, ...each }) => (
        <span key={key} className={styles["tooltipRow"]}>
          <span className={styles["tooltipName"]}>
            <SeriesSwatch area={area} pattern={pattern} />
            {label}
          </span>
          <span className={styles["tooltipValue"]}>
            {valueAt(each.values, index, each.formatValue, wording)}
          </span>
          {averaged && (
            <span className={styles["tooltipAverage"]}>
              {each.averages === null
                ? ""
                : valueAt(each.averages, index, each.formatValue, wording)}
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
  const { metrics, wording } = useChartStyle();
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
        aria-label={wording.messages.charts.dayByDay(title)}
        aria-describedby={summaryId}
        aria-valuetext={readingText(
          series,
          days,
          index ?? days.length - 1,
          wording,
        )}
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
