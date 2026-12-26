import { useRef, type CSSProperties, type ReactElement } from "react";
import {
  studioTabsMotionMs,
  studioTabsRadiiPx,
  studioTabsSizesPx,
} from "../../../style";
import { ChartTooltip } from "../../charts/ChartFrame";
import { useChartStyle } from "../../charts/use-chart-style";
import { useChartWidth } from "../../charts/use-chart-width";
import { EmptySurface } from "../../EmptySurface/EmptySurface";
import marks from "../chart-marks.module.css";
import { slotCenters } from "../column-slots";
import { StudioFigure } from "../StudioFigure";
import type { LineTick } from "./day-line-model";
import { rangeSharesOf, type RangeColumn } from "./garmin-chart-models";
import styles from "./RangeColumns.module.css";
import { roundedBarsHeight } from "./RoundedBars";
import { useRowPlot } from "./row-plot";
import { GROWN_ATTRIBUTE, useBarGrowth } from "./use-bar-growth";
import { useTouchablePoint } from "./use-touchable-point";

export interface RangeColumnsProps {
  title: string;
  summary: string;
  columns: readonly RangeColumn[];
  scale: { readonly low: number; readonly high: number };
  ticks: readonly LineTick[];
  replayKey: string;
  emptyMessage: string;
  empty: boolean;
  info?: { readonly label: string; readonly text: string } | undefined;
  plotHeight?: number | undefined;
}

const pixels = (value: number): string => `${String(value)}px`;

export function RangeColumns({
  title,
  summary,
  columns,
  scale,
  ticks,
  replayKey,
  emptyMessage,
  empty,
  info,
  plotHeight,
}: RangeColumnsProps): ReactElement {
  const words = useChartStyle().wording.messages.charts;
  const [area, width] = useChartWidth();
  const field = useRef<HTMLDivElement>(null);
  const rowHeight = roundedBarsHeight(useRowPlot());
  const height =
    plotHeight ?? Math.max(studioTabsSizesPx.dayLinePlot, rowHeight);
  const room = Math.max(0, width - studioTabsSizesPx.dayLineAxis);
  const centers = slotCenters(columns.length, room, 0);
  const { index, reader } = useTouchablePoint(centers);
  const active = index === null ? undefined : columns[index];
  const read = active ?? columns.at(-1);
  useBarGrowth(field, {
    side: "bottom",
    step: studioTabsMotionMs.stripStep,
    corner: studioTabsRadiiPx.rangeColumn,
    replayKey,
  });
  const span = scale.high - scale.low;
  const tickShare = (value: number): number =>
    span <= 0 ? 0 : (value - scale.low) / span;
  return (
    <StudioFigure
      title={title}
      summary={summary}
      revealed={
        info === undefined
          ? undefined
          : { figures: [], spoken: [], infoLabel: info.label, info: info.text }
      }
    >
      {(summaryId) => (
        <div ref={area} className={styles["plot"]}>
          {empty ? (
            <EmptySurface message={emptyMessage} size="sm" />
          ) : (
            <>
              <div
                ref={field}
                className={styles["field"]}
                data-part="range-columns"
                data-pointing={active !== undefined}
                aria-hidden="true"
                style={
                  {
                    "--plot-height": pixels(height),
                    "--axis-room": pixels(studioTabsSizesPx.dayLineAxis),
                  } as CSSProperties
                }
              >
                {ticks.map((tick) => (
                  <span
                    key={tick.value}
                    className={styles["tick"]}
                    data-part="range-tick"
                    style={
                      {
                        "--tick": String(tickShare(tick.value)),
                      } as CSSProperties
                    }
                  >
                    <span className={styles["tickLabel"]}>{tick.label}</span>
                  </span>
                ))}
                <div className={styles["columns"]}>
                  {columns.map((column, order) => {
                    const shares =
                      column.low === null || column.high === null
                        ? null
                        : rangeSharesOf(column.low, column.high, scale);
                    return (
                      <div
                        key={column.key}
                        className={styles["slot"]}
                        data-part="range-slot"
                        data-active={column === active}
                      >
                        <span className={styles["track"]}>
                          {shares !== null && (
                            <span
                              className={`${marks["mark"] ?? ""} ${styles["range"] ?? ""}`}
                              data-mark={column.mark}
                              data-part="range-column"
                              {...{ [GROWN_ATTRIBUTE]: order }}
                              style={
                                {
                                  "--bottom": String(shares.bottom),
                                  "--size": String(shares.size),
                                } as CSSProperties
                              }
                            />
                          )}
                        </span>
                        <span
                          className={styles["label"]}
                          data-part="range-label"
                        >
                          {column.label ?? "\u00a0"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div
                className={styles["reader"]}
                aria-label={words.dayByDay(title)}
                aria-describedby={summaryId}
                aria-valuetext={
                  read === undefined
                    ? undefined
                    : words.reading(read.title, read.valueText)
                }
                style={{ width: pixels(room), height: pixels(height) }}
                {...reader}
              />
              {active !== undefined && index !== null && (
                <ChartTooltip
                  lead={active.title}
                  value={active.valueText}
                  wraps
                  x={centers[index] ?? 0}
                  y={
                    active.high === null
                      ? 0
                      : height * (1 - tickShare(active.high))
                  }
                  plotWidth={width}
                />
              )}
            </>
          )}
        </div>
      )}
    </StudioFigure>
  );
}
