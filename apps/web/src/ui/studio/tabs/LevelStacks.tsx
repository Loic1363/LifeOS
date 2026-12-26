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
import {
  stackSharesOf,
  type LevelStack,
  type StackLevel,
} from "./garmin-chart-models";
import styles from "./LevelStacks.module.css";
import { roundedBarsHeight } from "./RoundedBars";
import { useRowPlot } from "./row-plot";
import { GROWN_ATTRIBUTE, useBarGrowth } from "./use-bar-growth";
import { useTouchablePoint } from "./use-touchable-point";

export interface LevelStacksProps {
  title: string;
  summary: string;
  stacks: readonly LevelStack[];
  levels: readonly StackLevel[];
  scaleTop: number;
  replayKey: string;
  emptyMessage: string;
  empty: boolean;
  info?: { readonly label: string; readonly text: string } | undefined;
  plotHeight?: number | undefined;
}

const pixels = (value: number): string => `${String(value)}px`;

export function LevelStacks({
  title,
  summary,
  stacks,
  levels,
  scaleTop,
  replayKey,
  emptyMessage,
  empty,
  info,
  plotHeight,
}: LevelStacksProps): ReactElement {
  const words = useChartStyle().wording.messages.charts;
  const [area, width] = useChartWidth();
  const field = useRef<HTMLDivElement>(null);
  const rowHeight = roundedBarsHeight(useRowPlot());
  const height =
    plotHeight ?? Math.max(studioTabsSizesPx.dayLinePlot, rowHeight);
  const centers = slotCenters(stacks.length, width, 0);
  const { index, reader } = useTouchablePoint(centers);
  const active = index === null ? undefined : stacks[index];
  const read = active ?? stacks.at(-1);
  useBarGrowth(field, {
    side: "bottom",
    step: studioTabsMotionMs.weekGrowStep,
    corner: studioTabsRadiiPx.levelStack,
    replayKey,
  });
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
                className={styles["stacks"]}
                data-part="level-stacks"
                data-pointing={active !== undefined}
                aria-hidden="true"
                style={{ "--plot-height": pixels(height) } as CSSProperties}
              >
                {stacks.map((stack, order) => {
                  const shares = stackSharesOf(stack.counts, scaleTop);
                  return (
                    <div
                      key={stack.key}
                      className={styles["slot"]}
                      data-part="stack-slot"
                      data-active={stack === active}
                    >
                      <span className={styles["track"]}>
                        <span
                          className={styles["column"]}
                          data-progress={stack.progress}
                          data-part="level-stack"
                          {...{ [GROWN_ATTRIBUTE]: order }}
                        >
                          {levels.map((level, at) =>
                            (stack.counts[at] ?? 0) <= 0 ? null : (
                              <span
                                key={level.key}
                                className={`${marks["mark"] ?? ""} ${styles["segment"] ?? ""}`}
                                data-mark={level.mark}
                                data-part="stack-segment"
                                style={
                                  {
                                    "--share": String(shares[at] ?? 0),
                                  } as CSSProperties
                                }
                              />
                            ),
                          )}
                        </span>
                      </span>
                      <span
                        className={styles["label"]}
                        data-part="stack-label"
                        data-strong={stack.progress}
                      >
                        {stack.label}
                      </span>
                    </div>
                  );
                })}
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
                {...reader}
              />
              {active !== undefined && index !== null && (
                <ChartTooltip
                  lead={active.title}
                  value={active.valueText}
                  wraps
                  x={centers[index] ?? 0}
                  y={0}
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
