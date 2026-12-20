import { memo, type CSSProperties, type ReactElement } from "react";
import { studioShares, studioSizesPx } from "../../style";
import { useNarrowViewport } from "../AppShell/use-narrow-viewport";
import { ChartTooltip } from "../charts/ChartFrame";
import { useChartStyle } from "../charts/use-chart-style";
import { useChartWidth } from "../charts/use-chart-width";
import { EmptySurface } from "../EmptySurface/EmptySurface";
import type { MatrixMark } from "./chart-marks";
import marks from "./chart-marks.module.css";
import styles from "./DayMatrix.module.css";
import { MarkLegend, type MarkLegendProps } from "./MarkLegend";
import {
  matrixLayoutOf,
  monthLabelsOf,
  placeOfDay,
  type MatrixLayout,
} from "./matrix-layout";
import { StudioFigure } from "./StudioFigure";
import { useActiveDay } from "./use-active-day";

export interface MatrixDay {
  readonly key: string;
  readonly title: string;
  readonly month: string;
  readonly mark: MatrixMark;
  readonly valueText: string;
  readonly detail?: string | undefined;
}

export interface DayMatrixProps {
  titleFrom: (firstDay: MatrixDay | undefined) => string;
  summaryOf: (days: readonly MatrixDay[]) => string;
  days: readonly MatrixDay[];
  firstRow: number;
  weekdays: readonly string[];
  legend: MarkLegendProps;
  emptyMessage: string;
}

interface PlotProps {
  title: string;
  summaryId: string;
  days: readonly MatrixDay[];
  weekdays: readonly string[];
  layout: MatrixLayout;
  width: number;
}

const LEAST_DAYS = 2;

const Squares = memo(function Squares({
  days,
}: {
  days: readonly MatrixDay[];
}): ReactElement {
  return (
    <>
      {days.map((day, index) => (
        <span
          key={day.key}
          className={`${marks["mark"] ?? ""} ${styles["square"] ?? ""}`}
          data-part="matrix-day"
          data-mark={day.mark}
          data-today={index === days.length - 1}
        />
      ))}
    </>
  );
});

function Plot({
  title,
  summaryId,
  days,
  weekdays,
  layout,
  width,
}: PlotProps): ReactElement {
  const { wording, metrics } = useChartStyle();
  const words = wording.messages.charts;
  const { cell, gap, pitch, firstRow } = layout;
  const { index, reader } = useActiveDay(days.length, layout);
  const active = index === null ? undefined : days[index];
  const read = active ?? days.at(-1);
  const place = index === null ? null : placeOfDay(index, firstRow);
  const namesEveryDay = pitch >= studioSizesPx.matrixName;
  return (
    <div
      className={styles["matrix"]}
      style={
        {
          "--cell": `${String(cell)}px`,
          "--gap": `${String(gap)}px`,
          "--corner": `${String(cell * studioShares.matrixCorner)}px`,
          "--first-row": String(firstRow + 1),
        } as CSSProperties
      }
    >
      <div className={styles["months"]} aria-hidden="true">
        {monthLabelsOf(
          days.map(({ month }) => month),
          layout,
          metrics.tickCharacter,
        ).map(({ week, label }) => (
          <span
            key={week}
            className={styles["month"]}
            data-part="matrix-month"
            style={{ "--week": String(week) } as CSSProperties}
          >
            {label}
          </span>
        ))}
      </div>
      <div className={styles["names"]} aria-hidden="true">
        {weekdays.map((name, row) => (
          <span key={name} className={styles["name"]}>
            {(namesEveryDay || row % 2 === 0) && name}
          </span>
        ))}
      </div>
      <div className={styles["area"]}>
        <div className={styles["squares"]} aria-hidden="true">
          <Squares days={days} />
        </div>
        <div
          className={styles["reader"]}
          aria-label={words.dayByDay(title)}
          aria-describedby={summaryId}
          aria-valuetext={
            read === undefined
              ? undefined
              : words.reading(
                  read.title,
                  read.detail === undefined
                    ? read.valueText
                    : `${read.valueText} · ${read.detail}`,
                )
          }
          {...reader}
        />
        {active !== undefined && place !== null && (
          <>
            <span
              className={styles["active"]}
              data-part="matrix-active"
              style={
                {
                  "--week": String(place.week),
                  "--row": String(place.row),
                } as CSSProperties
              }
            />
            <ChartTooltip
              lead={active.title}
              value={active.valueText}
              detail={active.detail}
              x={place.week * pitch + cell / 2}
              y={place.row * pitch}
              plotWidth={width - studioSizesPx.matrixNames}
            />
          </>
        )}
      </div>
    </div>
  );
}

export function DayMatrix({
  titleFrom,
  summaryOf,
  days,
  firstRow,
  weekdays,
  legend,
  emptyMessage,
}: DayMatrixProps): ReactElement {
  const [area, width] = useChartWidth();
  const onPhone = useNarrowViewport();
  const layout = matrixLayoutOf({
    days: days.length,
    firstRow,
    width,
    onPhone,
  });
  const shown = days.slice(layout.hiddenDays);
  const title = titleFrom(shown[0]);
  const drawn = days.length >= LEAST_DAYS;
  return (
    <StudioFigure
      title={title}
      summary={summaryOf(shown)}
      aside={drawn ? <MarkLegend {...legend} /> : undefined}
    >
      {(summaryId) => (
        <div ref={area}>
          {drawn ? (
            <Plot
              title={title}
              summaryId={summaryId}
              days={shown}
              weekdays={weekdays}
              layout={layout}
              width={width}
            />
          ) : (
            <EmptySurface message={emptyMessage} size="sm" />
          )}
        </div>
      )}
    </StudioFigure>
  );
}
