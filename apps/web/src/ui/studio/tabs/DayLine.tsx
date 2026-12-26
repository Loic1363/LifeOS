import {
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactElement,
  type RefObject,
} from "react";
import {
  cubicBezierCss,
  studioTabsEasings,
  studioTabsMotionMs,
  studioTabsSizesPx,
} from "../../../style";
import { useMediaQuery } from "../../AppShell/use-media-query";
import { ChartTooltip } from "../../charts/ChartFrame";
import { useChartStyle } from "../../charts/use-chart-style";
import { useChartWidth } from "../../charts/use-chart-width";
import { EmptySurface } from "../../EmptySurface/EmptySurface";
import { useThemeMediaQueries } from "../../theme/ThemeProvider";
import { StudioFigure } from "../StudioFigure";
import {
  areaPathOf,
  linePathOf,
  pathLengthOf,
  plotPointsOf,
  pointXOf,
  pointYOf,
  type LinePlot,
  type LinePoint,
  type LineScale,
} from "./day-line-model";
import styles from "./DayLine.module.css";
import { roundedBarsHeight } from "./RoundedBars";
import { useRowPlot } from "./row-plot";
import { useTouchablePoint } from "./use-touchable-point";

export interface DayLineProps {
  title: string;
  summary: string;
  points: readonly LinePoint[];
  scale: LineScale;
  replayKey: string;
  emptyMessage: string;
  empty: boolean;
  info?: { readonly label: string; readonly text: string } | undefined;
  filled?: boolean;
  plotHeight?: number | undefined;
}

const pixels = (value: number): string => `${String(value)}px`;

function useLineMotion(
  root: RefObject<SVGSVGElement | null>,
  replayKey: string,
): void {
  const still = useMediaQuery(useThemeMediaQueries().reducedMotion);
  useLayoutEffect(() => {
    const svg = root.current;
    if (still || svg === null) {
      return undefined;
    }
    const easing = cubicBezierCss(studioTabsEasings.barGrow);
    const run = (
      selector: string,
      frames: (element: SVGElement) => Keyframe[],
      timing: KeyframeAnimationOptions,
    ): Animation[] =>
      [...svg.querySelectorAll<SVGElement>(selector)].flatMap((element) =>
        typeof element.animate === "function"
          ? [
              element.animate(frames(element), {
                easing,
                fill: "backwards",
                ...timing,
              }),
            ]
          : [],
      );
    const animations = [
      ...run(
        "[data-draw]",
        (element) => {
          const length = element.getAttribute("data-draw") ?? "0";
          return [
            {
              strokeDasharray: `${length} ${length}`,
              strokeDashoffset: length,
            },
            { strokeDasharray: `${length} ${length}`, strokeDashoffset: "0" },
          ];
        },
        { duration: studioTabsMotionMs.dayLineDraw },
      ),
      ...run("[data-fade]", () => [{ opacity: 0 }, { opacity: 1 }], {
        duration: studioTabsMotionMs.dayLineFade,
        delay: studioTabsMotionMs.dayLineFadeDelay,
      }),
      ...run(
        "[data-pop]",
        () => [{ transform: "scale(0)" }, { transform: "scale(1)" }],
        {
          duration: studioTabsMotionMs.dayLineDot,
          delay: studioTabsMotionMs.dayLineDraw,
        },
      ),
    ];
    return () => {
      for (const animation of animations) {
        animation.cancel();
      }
    };
  }, [root, replayKey, still]);
}

function Plot({
  title,
  summaryId,
  points,
  scale,
  replayKey,
  width,
  height,
  filled,
}: {
  title: string;
  summaryId: string;
  points: readonly LinePoint[];
  scale: LineScale;
  replayKey: string;
  width: number;
  height: number;
  filled: boolean;
}): ReactElement {
  const words = useChartStyle().wording.messages.charts;
  const svg = useRef<SVGSVGElement>(null);
  const room = Math.max(0, width - studioTabsSizesPx.dayLineAxis);
  const plot: LinePlot = {
    width: room,
    height,
    inset: studioTabsSizesPx.dayLineInset,
  };
  const centers = points.map((_, index) =>
    pointXOf(index, points.length, plot),
  );
  const { index, reader } = useTouchablePoint(centers);
  useLineMotion(svg, replayKey);
  const values = plotPointsOf(
    points.map(({ value }) => value),
    scale,
    plot,
  );
  const averages = plotPointsOf(
    points.map(({ average }) => average),
    scale,
    plot,
  );
  const lastIndex = points.findLastIndex(({ value }) => value !== null);
  const last = values[lastIndex] ?? null;
  const active = index === null ? undefined : points[index];
  const activePoint = index === null ? null : (values[index] ?? null);
  const read = active ?? points[lastIndex];
  return (
    <>
      <div
        className={styles["field"]}
        data-pointing={active !== undefined}
        style={{ "--plot-height": pixels(height) } as CSSProperties}
      >
        <svg
          ref={svg}
          className={styles["svg"]}
          width={width}
          height={height}
          viewBox={`0 0 ${String(width)} ${String(height)}`}
          aria-hidden="true"
          data-part="day-line"
        >
          {scale.ticks.map((tick) => {
            const y = pointYOf(tick.value, scale, plot);
            return (
              <g key={tick.value} data-part="line-tick">
                <line
                  className={styles["grid"]}
                  x1={0}
                  x2={room}
                  y1={y}
                  y2={y}
                />
                <text
                  className={styles["tick"]}
                  x={room + studioTabsSizesPx.dayLineInset}
                  y={y}
                  dominantBaseline="middle"
                >
                  {tick.label}
                </text>
              </g>
            );
          })}
          {filled && (
            <path
              className={styles["area"]}
              d={areaPathOf(values, height)}
              data-fade=""
              data-part="line-area"
            />
          )}
          <path
            className={styles["average"]}
            d={linePathOf(averages)}
            data-fade=""
            data-part="line-average"
          />
          <path
            className={styles["line"]}
            d={linePathOf(values)}
            data-draw={String(Math.ceil(pathLengthOf(values)))}
            data-part="line-path"
          />
          {activePoint !== null && (
            <g data-part="line-active">
              <line
                className={styles["guide"]}
                x1={activePoint.x}
                x2={activePoint.x}
                y1={0}
                y2={height}
              />
              <circle
                className={styles["dot"]}
                cx={activePoint.x}
                cy={activePoint.y}
                r={studioTabsSizesPx.dayLineDot}
              />
            </g>
          )}
          {last !== null && (
            <circle
              className={styles["latest"]}
              cx={last.x}
              cy={last.y}
              r={studioTabsSizesPx.dayLineDot}
              data-pop=""
              data-part="line-latest"
            />
          )}
        </svg>
        <div className={styles["labels"]} style={{ width: pixels(room) }}>
          {points.map((point, at) =>
            point.label === undefined ? null : (
              <span
                key={point.key}
                className={styles["label"]}
                data-part="line-label"
                style={{ left: pixels(centers[at] ?? 0) }}
              >
                {point.label}
              </span>
            ),
          )}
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
          y={activePoint?.y ?? 0}
          plotWidth={width}
        />
      )}
    </>
  );
}

export function DayLine({
  title,
  summary,
  points,
  scale,
  replayKey,
  emptyMessage,
  empty,
  info,
  filled = false,
  plotHeight,
}: DayLineProps): ReactElement {
  const [area, width] = useChartWidth();
  const rowHeight = roundedBarsHeight(useRowPlot());
  const height =
    plotHeight ?? Math.max(studioTabsSizesPx.dayLinePlot, rowHeight);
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
          {empty || width <= 0 ? (
            empty ? (
              <EmptySurface message={emptyMessage} size="sm" />
            ) : null
          ) : (
            <Plot
              title={title}
              summaryId={summaryId}
              points={points}
              scale={scale}
              replayKey={replayKey}
              width={width}
              height={height}
              filled={filled}
            />
          )}
        </div>
      )}
    </StudioFigure>
  );
}
