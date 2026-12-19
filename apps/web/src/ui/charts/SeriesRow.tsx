import { memo, useMemo, type ReactElement, type ReactNode } from "react";
import {
  seriesRowModel,
  type RowSeries,
  type SeriesRowModel,
} from "./board-model";
import { dayPointing, usePointedDay, type DayCursor } from "./day-cursor";
import { valueAt } from "./day-readings";
import shared from "./OverlayChart.module.css";
import styles from "./SeriesRow.module.css";
import { SeriesSwatch, type SeriesSwatchProps } from "./SeriesSwatch";
import { useChartStyle } from "./use-chart-style";
import { useChartWidth } from "./use-chart-width";
import { useWording } from "../wording/WordingProvider";

export interface SeriesRowFrameProps extends SeriesSwatchProps {
  label: string;
  dated: boolean;
  reading?: ReactNode;
  waiting?: boolean;
  children?: ReactNode;
}

export function SeriesRowFrame({
  area,
  pattern,
  label,
  dated,
  reading,
  waiting = false,
  children,
}: SeriesRowFrameProps): ReactElement {
  return (
    <figure className={styles["row"]} aria-label={label}>
      <figcaption className={styles["head"]}>
        <span className={styles["name"]}>
          <SeriesSwatch area={area} pattern={pattern} />
          {label}
        </span>
        <span className={styles["reading"]}>{reading}</span>
      </figcaption>
      <div className={styles["plot"]} data-dated={dated} data-waiting={waiting}>
        {children}
      </div>
    </figure>
  );
}

export interface SeriesRowProps {
  series: RowSeries;
  range: string;
  emptyMessage: string;
  days: readonly Date[];
  cursor: DayCursor;
  dated: boolean;
}

function RowReading({
  series,
  range,
  days,
  cursor,
}: Pick<SeriesRowProps, "series" | "range" | "days" | "cursor">): ReactElement {
  const wording = useWording();
  const index = usePointedDay(cursor, days.length);
  const day = index === null ? undefined : days[index];
  return index === null || day === undefined ? (
    <>{range}</>
  ) : (
    <>
      {wording.formats.formatDate(day)}{" "}
      <span className={styles["value"]} data-part="day-value">
        {valueAt(series.values, index, series.formatValue, wording)}
      </span>
    </>
  );
}

const RowLine = memo(function RowLine({
  model,
  formatTick,
}: {
  model: SeriesRowModel;
  formatTick: (value: number) => string;
}): ReactElement {
  const { metrics } = useChartStyle();
  const { box, line } = model;
  return (
    <svg className={styles["canvas"]} aria-hidden="true">
      {model.valueTicks.map(({ value, y }) => (
        <g key={value}>
          <line
            className={shared["gridline"]}
            x1={box.left}
            x2={box.right}
            y1={y}
            y2={y}
          />
          <text
            className={styles["valueTick"]}
            data-part="value-tick"
            x={box.left - metrics.labelGap}
            y={y}
          >
            {formatTick(value)}
          </text>
        </g>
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
      <g
        className={shared["series"]}
        data-part="series"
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
    </svg>
  );
});

interface RowDayProps {
  model: SeriesRowModel;
  cursor: DayCursor;
  dayCount: number;
}

function RowDay({ model, cursor, dayCount }: RowDayProps): ReactElement | null {
  const { metrics } = useChartStyle();
  const index = usePointedDay(cursor, dayCount);
  const x = index === null ? undefined : model.positions[index];
  if (index === null || x === undefined) {
    return null;
  }
  const { box, line } = model;
  const height = line.heights[index] ?? null;
  return (
    <svg className={styles["canvas"]} aria-hidden="true">
      <line
        className={shared["guide"]}
        data-part="day-line"
        x1={x}
        x2={x}
        y1={box.top}
        y2={box.bottom}
      />
      {height !== null && (
        <g className={shared["series"]} data-area={line.area}>
          <circle
            className={shared["point"]}
            data-part="point"
            cx={x}
            cy={height}
            r={metrics.markerRadius}
          />
        </g>
      )}
    </svg>
  );
}

export const SeriesRow = memo(function SeriesRow({
  series,
  range,
  emptyMessage,
  days,
  cursor,
  dated,
}: SeriesRowProps): ReactElement {
  const style = useChartStyle();
  const [plot, width] = useChartWidth();
  const model = useMemo(
    () => seriesRowModel({ series, days, width, dated, style }),
    [series, days, width, dated, style],
  );
  return (
    <SeriesRowFrame
      area={series.area}
      pattern={series.pattern}
      label={series.label}
      dated={dated}
      reading={
        <RowReading series={series} range={range} days={days} cursor={cursor} />
      }
    >
      <div
        ref={plot}
        className={styles["surface"]}
        data-part="surface"
        {...dayPointing(cursor, model?.positions ?? [])}
      >
        {model === null ? (
          <p className={shared["empty"]}>{emptyMessage}</p>
        ) : (
          <>
            <RowLine model={model} formatTick={series.formatTick} />
            <RowDay model={model} cursor={cursor} dayCount={days.length} />
          </>
        )}
      </div>
    </SeriesRowFrame>
  );
});
