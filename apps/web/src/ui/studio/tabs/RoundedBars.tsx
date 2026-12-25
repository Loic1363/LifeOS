import { useRef, type CSSProperties, type ReactElement } from "react";
import {
  studioTabsMotionMs,
  studioTabsRadiiPx,
  studioTabsSizesPx,
} from "../../../style";
import { ChartTooltip } from "../../charts/ChartFrame";
import { useChartStyle } from "../../charts/use-chart-style";
import { useChartWidth } from "../../charts/use-chart-width";
import { newestColumns } from "../../charts/whole-columns";
import { EmptySurface } from "../../EmptySurface/EmptySurface";
import type { MatrixMark } from "../chart-marks";
import marks from "../chart-marks.module.css";
import { shareOf, slotCenters, slotWidth } from "../column-slots";
import { StudioFigure } from "../StudioFigure";
import { rowPlotHeight, useRowPlot, type RowPlot } from "./row-plot";
import styles from "./RoundedBars.module.css";
import { GROWN_ATTRIBUTE, useBarGrowth } from "./use-bar-growth";
import { useTouchablePoint } from "./use-touchable-point";

export interface RoundedBar {
  readonly key: string;
  readonly title: string;
  readonly value: number | null;
  readonly mark: MatrixMark;
  readonly valueLabel: string;
  readonly label: string;
  readonly strong: boolean;
  readonly valueText: string;
  readonly detail?: string | undefined;
  readonly progress?: boolean | undefined;
  readonly shortLabel?: string | undefined;
}

export interface BarGoal {
  readonly value: number;
  readonly label: string;
}

export interface BarsInfo {
  readonly label: string;
  readonly text: string;
}

export interface RoundedBarsProps {
  title: string;
  summary: string;
  bars: readonly RoundedBar[];
  scaleTop: number;
  goal?: BarGoal | undefined;
  replayKey: string;
  emptyMessage: string;
  info?: BarsInfo | undefined;
  fitLeast?: number | undefined;
  emptyAsStub?: boolean;
  plotHeight?: number | undefined;
  slotRoom?: number | undefined;
}

interface PlotProps extends Omit<
  RoundedBarsProps,
  "summary" | "emptyMessage" | "info" | "fitLeast"
> {
  summaryId: string;
  width: number;
  smallLabels?: boolean;
}

const LEAST_BARS = 2;
const EMPTY_LINE = "\u00a0";

const pixels = (value: number): string => `${String(value)}px`;

export function roundedBarsHeight(plot: RowPlot | null): number {
  return plot === null
    ? studioTabsSizesPx.nightBarsPlot
    : Math.max(0, rowPlotHeight(plot) - studioTabsSizesPx.nightBarsFoot);
}

export function barsThatFit(
  count: number,
  width: number,
  least: number,
  room: number = studioTabsSizesPx.nightBarRoom,
): number {
  const fitting = Math.floor(Math.max(0, width) / room);
  return Math.min(count, Math.max(least, fitting));
}

export function roundedBarWidth(slot: number): number {
  return Math.max(
    1,
    Math.min(
      studioTabsSizesPx.nightBar,
      slot - studioTabsSizesPx.nightBarGapLeast,
    ),
  );
}

function Plot({
  title,
  summaryId,
  bars,
  scaleTop,
  goal,
  replayKey,
  width,
  emptyAsStub = false,
  plotHeight,
  smallLabels = false,
  slotRoom = studioTabsSizesPx.nightBarRoom,
}: PlotProps): ReactElement {
  const words = useChartStyle().wording.messages.charts;
  const field = useRef<HTMLDivElement>(null);
  const rowHeight = roundedBarsHeight(useRowPlot());
  const height = plotHeight ?? rowHeight;
  const goalRoom = goal === undefined ? 0 : studioTabsSizesPx.goalLabel;
  const room = Math.max(0, width - goalRoom);
  const slot = slotWidth(bars.length, room, 0);
  const centers = slotCenters(bars.length, room, 0);
  const { index, reader } = useTouchablePoint(centers);
  const active = index === null ? undefined : bars[index];
  const read = active ?? bars.at(-1);
  useBarGrowth(field, {
    side: "bottom",
    step: studioTabsMotionMs.barGrowStep,
    corner: studioTabsRadiiPx.nightBar,
    replayKey,
  });
  return (
    <>
      <div
        ref={field}
        className={styles["bars"]}
        data-part="rounded-bars"
        data-pointing={active !== undefined}
        data-narrow={slot < slotRoom}
        data-small-labels={smallLabels}
        aria-hidden="true"
        style={
          {
            "--plot-height": pixels(height),
            "--bar-width": pixels(roundedBarWidth(slot)),
            "--goal-room": pixels(goalRoom),
          } as CSSProperties
        }
      >
        {bars.map((bar, order) => (
          <div
            key={bar.key}
            className={styles["slot"]}
            data-part="bar-slot"
            data-active={bar === active}
          >
            <span className={styles["track"]}>
              {bar.value === null ? (
                <span
                  className={`${marks["mark"] ?? ""} ${styles["bar"] ?? ""}`}
                  data-mark="missing"
                  data-part="empty-slot"
                />
              ) : emptyAsStub && bar.value <= 0 ? (
                <span
                  className={`${marks["mark"] ?? ""} ${styles["bar"] ?? ""}`}
                  data-mark="missing"
                  data-stub="true"
                  data-progress={bar.progress === true}
                  data-part="empty-bar"
                />
              ) : (
                <span
                  className={`${marks["mark"] ?? ""} ${styles["bar"] ?? ""}`}
                  data-mark={bar.mark}
                  data-progress={bar.progress === true}
                  data-part="rounded-bar"
                  {...{ [GROWN_ATTRIBUTE]: order }}
                  style={
                    {
                      "--share": String(shareOf(bar.value, scaleTop)),
                    } as CSSProperties
                  }
                />
              )}
            </span>
            <span className={styles["value"]} data-part="bar-value">
              {bar.valueLabel === "" ? EMPTY_LINE : bar.valueLabel}
            </span>
            <span
              className={styles["label"]}
              data-part="bar-label"
              data-strong={bar.strong}
            >
              {smallLabels && slot < slotRoom
                ? (bar.shortLabel ?? bar.label)
                : bar.label}
            </span>
          </div>
        ))}
        {goal !== undefined && (
          <span
            className={styles["goal"]}
            data-part="goal-line"
            style={
              {
                "--goal": String(shareOf(goal.value, scaleTop)),
              } as CSSProperties
            }
          >
            <span className={styles["goalLabel"]} data-part="goal-label">
              {goal.label}
            </span>
          </span>
        )}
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
      {active !== undefined && index !== null && (
        <ChartTooltip
          lead={active.title}
          value={active.valueText}
          detail={active.detail}
          wraps
          x={centers[index] ?? 0}
          y={
            active.value === null
              ? 0
              : height * (1 - shareOf(active.value, scaleTop))
          }
          plotWidth={width}
        />
      )}
    </>
  );
}

export function RoundedBars({
  title,
  summary,
  bars,
  emptyMessage,
  info,
  fitLeast,
  ...plot
}: RoundedBarsProps): ReactElement {
  const [area, width] = useChartWidth();
  const goalRoom = plot.goal === undefined ? 0 : studioTabsSizesPx.goalLabel;
  const shown =
    fitLeast === undefined
      ? bars
      : newestColumns(
          bars,
          barsThatFit(bars.length, width - goalRoom, fitLeast, plot.slotRoom),
        );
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
          {shown.length >= LEAST_BARS ? (
            <Plot
              {...plot}
              title={title}
              bars={shown}
              smallLabels={fitLeast !== undefined}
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
