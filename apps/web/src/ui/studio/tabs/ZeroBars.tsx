import {
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type ReactElement,
  type RefObject,
} from "react";
import {
  studioTabsMotionMs,
  studioTabsRadiiPx,
  studioTabsSizesPx,
} from "../../../style";
import { useMediaQuery } from "../../AppShell/use-media-query";
import { ChartTooltip } from "../../charts/ChartFrame";
import { useChartStyle } from "../../charts/use-chart-style";
import { newestColumns } from "../../charts/whole-columns";
import { EmptySurface } from "../../EmptySurface/EmptySurface";
import { useThemeMediaQueries } from "../../theme/ThemeProvider";
import { areaMarkOf } from "../chart-marks";
import marks from "../chart-marks.module.css";
import { slotCenters, slotWidth } from "../column-slots";
import { StudioFigure } from "../StudioFigure";
import { growthTiming } from "./use-bar-growth";
import { useElementSize } from "./use-element-size";
import { useTouchablePoint } from "./use-touchable-point";
import { zeroBarsLayoutOf, type ZeroBar } from "./zero-bars-model";
import styles from "./ZeroBars.module.css";

export interface ZeroBarsProps {
  title: string;
  summary: string;
  bars: readonly ZeroBar[];
  replayKey: string;
  emptyMessage: string;
  empty: boolean;
  info: { readonly label: string; readonly text: string };
  fills?: boolean;
  titleOf?: ((shown: number) => string) | undefined;
}

const SIZES = studioTabsSizesPx;
const EMPTY_LINE = "\u00a0";
const LEAST_BARS = 2;

export function zeroBarsThatFit(count: number, width: number): number {
  return Math.min(
    count,
    Math.max(LEAST_BARS, Math.floor(Math.max(0, width) / SIZES.zeroBarSlot)),
  );
}

const pixels = (value: number): string => `${String(value)}px`;

function growthOf(below: boolean, corner: number): Keyframe[] {
  const round = `round ${String(corner)}px`;
  return [
    { clipPath: `inset(${below ? "0 0 100% 0" : "100% 0 0 0"} ${round})` },
    { clipPath: `inset(0 ${round})` },
  ];
}

function useZeroGrowth(
  root: RefObject<HTMLElement | null>,
  replayKey: string,
): void {
  const still = useMediaQuery(useThemeMediaQueries().reducedMotion);
  useLayoutEffect(() => {
    const field = root.current;
    if (still || field === null) {
      return undefined;
    }
    const animations = [
      ...field.querySelectorAll<HTMLElement>("[data-grow-order]"),
    ].flatMap((element) =>
      typeof element.animate === "function"
        ? [
            element.animate(
              growthOf(
                element.getAttribute("data-below") === "true",
                studioTabsRadiiPx.nightBar,
              ),
              growthTiming(
                Number(element.getAttribute("data-grow-order")),
                studioTabsMotionMs.barGrowStep,
              ),
            ),
          ]
        : [],
    );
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
  bars,
  replayKey,
  width,
  height,
}: {
  title: string;
  summaryId: string;
  bars: readonly ZeroBar[];
  replayKey: string;
  width: number;
  height: number;
}): ReactElement {
  const words = useChartStyle().wording.messages.charts;
  const field = useRef<HTMLDivElement>(null);
  const slot = slotWidth(bars.length, width, 0);
  const centers = slotCenters(bars.length, width, 0);
  const { index, reader } = useTouchablePoint(centers);
  const active = index === null ? undefined : bars[index];
  const read = active ?? bars.at(-1);
  const layout = zeroBarsLayoutOf(
    bars.map(({ value }) => value),
    height,
    SIZES.zeroBarLeast,
  );
  useZeroGrowth(field, replayKey);
  const activeShape = index === null ? null : (layout.shapes[index] ?? null);
  return (
    <>
      <div
        ref={field}
        className={styles["bars"]}
        data-part="zero-bars"
        data-pointing={active !== undefined}
        data-narrow={slot < SIZES.zeroBarSlot}
        aria-hidden="true"
        style={
          {
            "--plot-height": pixels(height),
            "--zero": pixels(layout.zero),
            "--bar-width": pixels(
              Math.max(
                1,
                Math.min(SIZES.zeroBar, slot - SIZES.nightBarGapLeast),
              ),
            ),
          } as CSSProperties
        }
      >
        <span className={styles["zeroLine"]} data-part="zero-line" />
        {bars.map((bar, order) => {
          const shape = layout.shapes[order] ?? null;
          return (
            <div
              key={bar.key}
              className={styles["slot"]}
              data-part="zero-slot"
              data-active={bar === active}
            >
              <span className={styles["track"]}>
                {shape === null ? (
                  <span
                    className={`${marks["mark"] ?? ""} ${styles["missing"] ?? ""}`}
                    data-mark="missing"
                    data-part="zero-empty"
                  />
                ) : (
                  <span
                    className={`${marks["mark"] ?? ""} ${styles["bar"] ?? ""}`}
                    data-mark={bar.strong ? areaMarkOf(3) : "neutral"}
                    data-progress={bar.current === true}
                    data-below={shape.below}
                    data-grow-order={order}
                    data-part="zero-bar"
                    style={{
                      top: pixels(shape.top),
                      height: pixels(shape.height),
                    }}
                  />
                )}
              </span>
              <span className={styles["value"]} data-part="bar-value">
                {bar.valueLabel === "" ? EMPTY_LINE : bar.valueLabel}
              </span>
              <span className={styles["label"]} data-part="bar-label">
                {bar.label}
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
          y={activeShape === null ? layout.zero : activeShape.top}
          plotWidth={width}
        />
      )}
    </>
  );
}

export function ZeroBars({
  title,
  summary,
  bars,
  replayKey,
  emptyMessage,
  empty,
  info,
  fills = false,
  titleOf,
}: ZeroBarsProps): ReactElement {
  const { metrics } = useChartStyle();
  const [area, size] = useElementSize({
    width: metrics.fallbackWidth,
    height: SIZES.zeroBarsPlot + SIZES.zeroBarFoot,
  });
  const height = fills
    ? Math.max(SIZES.zeroBarsPlot, size.height - SIZES.zeroBarFoot)
    : SIZES.zeroBarsPlot;
  const shown = newestColumns(bars, zeroBarsThatFit(bars.length, size.width));
  const shownTitle = titleOf === undefined ? title : titleOf(shown.length);
  return (
    <StudioFigure
      title={shownTitle}
      summary={summary}
      revealed={{
        figures: [],
        spoken: [],
        infoLabel: info.label,
        info: info.text,
      }}
    >
      {(summaryId) => (
        <div
          ref={area}
          className={styles["plot"]}
          data-fills={fills || undefined}
        >
          {empty || shown.length === 0 ? (
            <EmptySurface message={emptyMessage} size="sm" />
          ) : (
            <Plot
              title={shownTitle}
              summaryId={summaryId}
              bars={shown}
              replayKey={replayKey}
              width={size.width}
              height={height}
            />
          )}
        </div>
      )}
    </StudioFigure>
  );
}
