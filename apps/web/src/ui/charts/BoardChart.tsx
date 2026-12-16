import { memo, useId, useMemo, type ReactElement } from "react";
import { formatLongDate } from "../../style";
import styles from "./BoardChart.module.css";
import { boardModel } from "./board-model";
import { dayPointing, usePointedDay, type DayCursor } from "./day-cursor";
import {
  DAY_VALUE_HEADING,
  WEEK_AVERAGE_HEADING,
  readingText,
  valueAt,
} from "./day-readings";
import shared from "./OverlayChart.module.css";
import type { OverlayLine, OverlayModel, OverlaySeries } from "./overlay-model";
import { SeriesSwatch } from "./SeriesSwatch";
import { pointReader } from "./use-active-point";
import { useChartStyle } from "./use-chart-style";
import { useChartWidth } from "./use-chart-width";

export const MOST_THICK_LINES = 8;

export type BoardSpan = "regular" | "narrow";

type PanelSide = "left" | "right" | "under";

export interface BoardChartProps {
  title: string;
  summary: string;
  emptyMessage: string;
  series: readonly OverlaySeries[];
  days: readonly Date[];
  cursor: DayCursor;
  brought: string | null;
  span: BoardSpan;
}

const BoardLine = memo(function BoardLine({
  line,
  brought,
}: {
  line: OverlayLine;
  brought: boolean;
}): ReactElement {
  const { metrics } = useChartStyle();
  return (
    <g
      className={shared["series"]}
      data-part="series"
      data-series={line.key}
      data-area={line.area}
      data-pattern={line.pattern}
      data-brought={brought}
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
  );
});

const BoardLines = memo(function BoardLines({
  model,
  brought,
}: {
  model: OverlayModel;
  brought: string | null;
}): ReactElement {
  const { metrics } = useChartStyle();
  const { box } = model;
  const inFront = model.lines.filter((line) => line.key === brought);
  const behind = model.lines.filter((line) => line.key !== brought);
  return (
    <svg
      className={styles["lines"]}
      data-part="lines"
      data-dimming={inFront.length > 0}
      data-dense={model.lines.length > MOST_THICK_LINES}
      aria-hidden="true"
    >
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
      {model.timeTicks.map((tick) => (
        <text
          key={tick.date.toISOString()}
          className={shared["tick"]}
          x={tick.x}
          y={box.outerHeight - metrics.labelGap}
        >
          {tick.label}
        </text>
      ))}
      {[...behind, ...inFront].map((line) => (
        <BoardLine key={line.key} line={line} brought={line.key === brought} />
      ))}
    </svg>
  );
});

interface DayProps {
  model: OverlayModel;
  title: string;
  summaryId: string;
  series: readonly OverlaySeries[];
  days: readonly Date[];
  cursor: DayCursor;
  span: BoardSpan;
}

function sideOf({ box }: OverlayModel, x: number, span: BoardSpan): PanelSide {
  if (span === "narrow") {
    return "under";
  }
  return x > box.left + box.width / 2 ? "left" : "right";
}

interface DayPanelProps {
  series: readonly OverlaySeries[];
  day: Date;
  index: number;
  x: number;
  side: PanelSide;
}

function DayPanel({
  series,
  day,
  index,
  x,
  side,
}: DayPanelProps): ReactElement {
  const averaged = series.some((each) => each.averages !== null);
  return (
    <div
      className={styles["panel"]}
      data-part="panel"
      data-side={side}
      data-averaged={averaged}
      style={side === "under" ? undefined : { left: x }}
      aria-hidden="true"
    >
      <span className={styles["panelDay"]}>{formatLongDate(day)}</span>
      {averaged && (
        <>
          <span className={styles["panelHeading"]}>{DAY_VALUE_HEADING}</span>
          <span className={styles["panelHeading"]}>{WEEK_AVERAGE_HEADING}</span>
        </>
      )}
      {series.map((each) => (
        <span key={each.key} className={styles["panelRow"]}>
          <span className={styles["panelName"]}>
            <SeriesSwatch area={each.area} pattern={each.pattern} />
            {each.label}
          </span>
          <span className={styles["panelValue"]}>
            {valueAt(each.values, index, each.formatValue)}
          </span>
          {averaged && (
            <span className={styles["panelAverage"]}>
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

function BoardDay({
  model,
  title,
  summaryId,
  series,
  days,
  cursor,
  span,
}: DayProps): ReactElement {
  const { metrics } = useChartStyle();
  const index = usePointedDay(cursor, days.length);
  const { box, positions } = model;
  const x = index === null ? undefined : positions[index];
  const day = index === null ? undefined : days[index];
  return (
    <>
      {index !== null && x !== undefined && day !== undefined && (
        <>
          <svg className={styles["pointed"]} aria-hidden="true">
            <line
              className={shared["guide"]}
              data-part="day-line"
              x1={x}
              x2={x}
              y1={box.top}
              y2={box.bottom}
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
          <DayPanel
            series={series}
            day={day}
            index={index}
            x={x}
            side={sideOf(model, x, span)}
          />
        </>
      )}
      <div
        className={shared["reader"]}
        aria-label={`${title}, day by day`}
        aria-describedby={summaryId}
        aria-valuetext={readingText(series, days, index ?? days.length - 1)}
        {...pointReader({ positions, index, choose: cursor.point })}
        {...dayPointing(cursor, positions)}
      />
    </>
  );
}

export function BoardChart({
  title,
  summary,
  emptyMessage,
  series,
  days,
  cursor,
  brought,
  span,
}: BoardChartProps): ReactElement {
  const style = useChartStyle();
  const [plot, width] = useChartWidth();
  const summaryId = useId();
  const { heightBoard, heightLg } = style.metrics;
  const height = span === "narrow" ? heightLg : heightBoard;
  const model = useMemo(
    () => boardModel({ series, days, width, height, style }),
    [series, days, width, height, style],
  );
  return (
    <figure className={shared["chart"]} aria-label={title}>
      <p id={summaryId} className={shared["summary"]}>
        {summary}
      </p>
      <div ref={plot} className={styles["plot"]} data-span={span}>
        {model === null ? (
          <p className={shared["empty"]}>{emptyMessage}</p>
        ) : (
          <>
            <BoardLines model={model} brought={brought} />
            <BoardDay
              model={model}
              title={title}
              summaryId={summaryId}
              series={series}
              days={days}
              cursor={cursor}
              span={span}
            />
          </>
        )}
      </div>
    </figure>
  );
}
