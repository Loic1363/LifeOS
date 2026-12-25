import { useRef, type CSSProperties, type ReactElement } from "react";
import { studioTabsMotionMs, studioTabsSizesPx } from "../../../style";
import { ChartTooltip } from "../../charts/ChartFrame";
import { useChartStyle } from "../../charts/use-chart-style";
import { useChartWidth } from "../../charts/use-chart-width";
import { EmptySurface } from "../../EmptySurface/EmptySurface";
import { shareOf } from "../column-slots";
import { StudioFigure } from "../StudioFigure";
import { useActiveRow } from "../use-active-row";
import styles from "./BarList.module.css";
import { rowPlotHeight, useRowPlot, type RowPlot } from "./row-plot";
import { GROWN_ATTRIBUTE, useBarGrowth } from "./use-bar-growth";
import { touchableRows } from "./use-touchable-point";

export interface ListBar {
  readonly key: string;
  readonly label: string;
  readonly value: number | null;
  readonly valueLabel: string;
  readonly current: boolean;
  readonly title: string;
  readonly valueText: string;
}

export interface BarListProps {
  title: string;
  summary: string;
  rows: readonly ListBar[];
  scaleTop: number;
  replayKey: string;
  emptyMessage: string;
}

interface ListProps extends Omit<BarListProps, "summary" | "emptyMessage"> {
  summaryId: string;
  width: number;
}

const LEAST_ROWS = 2;

export function barListHeight(plot: RowPlot | null, rows: number): number {
  return plot === null ? rows * studioTabsSizesPx.weekRow : rowPlotHeight(plot);
}

function List({
  title,
  summaryId,
  rows,
  scaleTop,
  replayKey,
  width,
}: ListProps): ReactElement {
  const words = useChartStyle().wording.messages.charts;
  const field = useRef<HTMLDivElement>(null);
  const height = barListHeight(useRowPlot(), rows.length);
  const active = useActiveRow(rows.length, height / rows.length);
  const shown = active.index === null ? undefined : rows[active.index];
  const read = shown ?? rows.at(-1);
  useBarGrowth(field, {
    side: "left",
    step: studioTabsMotionMs.weekGrowStep,
    corner: studioTabsSizesPx.weekBar / 2,
    replayKey,
  });
  return (
    <div className={styles["list"]}>
      <div
        ref={field}
        className={styles["rows"]}
        data-part="bar-list"
        data-pointing={shown !== undefined}
        aria-hidden="true"
        style={{ "--list-height": `${String(height)}px` } as CSSProperties}
      >
        {rows.map((row, order) => (
          <div
            key={row.key}
            className={styles["row"]}
            data-part="list-row"
            data-current={row.current}
            data-active={row === shown}
          >
            <span className={styles["label"]}>{row.label}</span>
            <span className={styles["track"]}>
              {row.value !== null && (
                <span
                  className={styles["bar"]}
                  data-part="list-bar"
                  {...{ [GROWN_ATTRIBUTE]: order }}
                  style={
                    {
                      "--share": String(shareOf(row.value, scaleTop)),
                    } as CSSProperties
                  }
                />
              )}
            </span>
            <span className={styles["value"]}>{row.valueLabel}</span>
            {row === shown && (
              <ChartTooltip
                lead={row.title}
                value={row.valueText}
                wraps
                x={width / 2}
                y={0}
                plotWidth={width}
              />
            )}
          </div>
        ))}
      </div>
      <div
        className={styles["reader"]}
        aria-label={words.weekByWeek(title)}
        aria-describedby={summaryId}
        aria-valuetext={
          read === undefined
            ? undefined
            : words.reading(read.title, read.valueText)
        }
        {...touchableRows(active.reader)}
      />
    </div>
  );
}

export function BarList({
  title,
  summary,
  rows,
  emptyMessage,
  ...list
}: BarListProps): ReactElement {
  const [area, width] = useChartWidth();
  return (
    <StudioFigure title={title} summary={summary}>
      {(summaryId) => (
        <div ref={area}>
          {rows.length >= LEAST_ROWS ? (
            <List
              {...list}
              title={title}
              rows={rows}
              summaryId={summaryId}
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
