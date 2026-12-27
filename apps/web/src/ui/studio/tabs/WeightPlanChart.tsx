import {
  useId,
  useMemo,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { studioTabsSizesPx } from "../../../style";
import { ChartTooltip } from "../../charts/ChartFrame";
import { pointReader, pointedIndex } from "../../charts/use-active-point";
import { useChartStyle } from "../../charts/use-chart-style";
import { EmptySurface } from "../../EmptySurface/EmptySurface";
import { RevealHeading } from "../RevealHeading";
import { useElementSize } from "./use-element-size";
import {
  linePointsOf,
  lineValueOn,
  weightChartPlotOf,
  weightChartScalesOf,
  type WeightChartFrame,
  type WeightChartInput,
  type WeightChartPlot,
} from "./weight-chart-model";
import styles from "./WeightPlanChart.module.css";

export interface WeightPlanChartProps {
  title: string;
  summary: string;
  input: WeightChartInput;
  empty: boolean;
  emptyMessage: string;
  info: { readonly label: string; readonly text: string };
  aside?: ReactNode;
}

const pixels = (value: number): string => `${String(value)}px`;

const SIZES = studioTabsSizesPx;

const plainId = (id: string): string => id.replace(/[^a-zA-Z0-9_-]/g, "");

function insidePlot(y: number, plot: WeightChartPlot): boolean {
  return y >= plot.plotTop && y <= plot.plotBottom;
}

function Marks({
  plot,
  hatchId,
  clipId,
  width,
  height,
}: {
  plot: WeightChartPlot;
  hatchId: string;
  clipId: string;
  width: number;
  height: number;
}): ReactElement {
  const target = plot.target;
  const start = plot.start;
  const arrival = plot.arrival;
  const fresh = plot.freshStart;
  return (
    <>
      <defs>
        <pattern
          id={hatchId}
          width={SIZES.weightHatch}
          height={SIZES.weightHatch}
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <line
            className={styles["hatch"]}
            x1={0}
            y1={0}
            x2={0}
            y2={SIZES.weightHatch}
          />
        </pattern>
        <clipPath id={clipId}>
          <rect
            x={plot.plotLeft}
            y={0}
            width={Math.max(0, plot.plotRight - plot.plotLeft)}
            height={height}
          />
        </clipPath>
      </defs>
      {plot.yTicks.map((tick) => (
        <g key={tick.label} data-part="weight-tick">
          <line
            className={styles["grid"]}
            x1={plot.plotLeft}
            x2={plot.plotRight}
            y1={tick.y}
            y2={tick.y}
          />
          <text
            className={styles["tick"]}
            x={plot.plotRight + SIZES.weightLabelGap}
            y={tick.y}
            dominantBaseline="middle"
          >
            {tick.label}
          </text>
        </g>
      ))}
      {plot.xTicks.map((tick) => (
        <text
          key={tick.key}
          className={styles["tick"]}
          x={tick.x}
          y={height - SIZES.weightLabelGap}
          textAnchor="middle"
          data-part="weight-date"
        >
          {tick.label}
        </text>
      ))}
      <g clipPath={`url(#${clipId})`}>
        {plot.bandPath !== null && (
          <g data-part="weight-band">
            <path className={styles["band"]} d={plot.bandPath} />
            <path d={plot.bandPath} fill={`url(#${hatchId})`} />
          </g>
        )}
        {plot.bandTopPath !== null && (
          <path
            className={styles["bandEdge"]}
            d={plot.bandTopPath}
            data-part="weight-band-edge"
          />
        )}
        {target !== null && insidePlot(target.y, plot) && (
          <line
            className={styles["target"]}
            x1={plot.plotLeft}
            x2={plot.plotRight}
            y1={target.y}
            y2={target.y}
            data-part="weight-target"
          />
        )}
        {fresh !== null && (
          <line
            className={styles["fresh"]}
            x1={fresh.x}
            x2={fresh.x}
            y1={plot.plotTop}
            y2={plot.plotBottom}
            data-part="weight-fresh-start"
          />
        )}
        {plot.todayX !== null && (
          <line
            className={styles["today"]}
            x1={plot.todayX}
            x2={plot.todayX}
            y1={plot.plotTop}
            y2={plot.plotBottom}
            data-part="weight-today"
          />
        )}
        {plot.projectionPath !== null && (
          <path
            className={styles["projection"]}
            d={plot.projectionPath}
            data-part="weight-projection"
          />
        )}
        {plot.estimates.map((estimate) => (
          <circle
            key={estimate.key}
            className={styles["estimate"]}
            cx={estimate.x}
            cy={estimate.y}
            r={SIZES.weightEstimate}
            data-part="weight-estimate"
          />
        ))}
        {plot.line.map((segment) => (
          <path
            key={segment.key}
            className={styles["line"]}
            d={segment.path}
            data-over={segment.over}
            data-part={segment.over ? "weight-over-plan" : "weight-weigh-ins"}
          />
        ))}
      </g>
      {target !== null && insidePlot(target.y, plot) && (
        <text
          className={styles["label"]}
          x={plot.plotLeft + SIZES.weightLabelGap}
          y={target.y - SIZES.weightLabelGap}
          data-part="weight-target-label"
        >
          {target.label}
        </text>
      )}
      {fresh !== null && (
        <text
          className={styles["label"]}
          x={fresh.x + SIZES.weightLabelGap / 2}
          y={plot.plotTop - SIZES.weightLabelGap / 2}
          data-part="weight-fresh-start-label"
        >
          {fresh.label}
        </text>
      )}
      {start !== null && insidePlot(start.y, plot) && (
        <g data-part="weight-start">
          <circle
            className={styles["start"]}
            cx={start.x}
            cy={start.y}
            r={SIZES.weightStart}
          />
          <text
            className={styles["label"]}
            x={start.x + SIZES.weightLabelGap}
            y={start.y - SIZES.weightLabelGap * 2}
          >
            {start.label}
          </text>
        </g>
      )}
      {arrival !== null && insidePlot(arrival.y, plot) && (
        <g data-part="weight-arrival">
          <circle
            className={styles["arrival"]}
            cx={arrival.x}
            cy={arrival.y}
            r={SIZES.weightRing}
          />
          <text
            className={styles["label"]}
            x={arrival.x}
            y={arrival.y + SIZES.weightRing + SIZES.weightLabelGap * 2}
            textAnchor={
              arrival.x > width - SIZES.weightTickRoom * 2 ? "end" : "middle"
            }
          >
            {arrival.label}
          </text>
        </g>
      )}
      {plot.milestones.map((milestone) => (
        <g key={milestone.key} data-part="weight-milestone">
          <circle
            className={styles["badgeRing"]}
            cx={milestone.x}
            cy={milestone.y}
            r={SIZES.weightBadge}
          />
          <text
            className={styles["badgeNumber"]}
            x={milestone.x}
            y={milestone.y}
            textAnchor="middle"
            dominantBaseline="central"
          >
            {milestone.label}
          </text>
        </g>
      ))}
    </>
  );
}

function Plot({
  title,
  summaryId,
  input,
  width,
  height,
}: {
  title: string;
  summaryId: string;
  input: WeightChartInput;
  width: number;
  height: number;
}): ReactElement {
  const { curve, wording } = useChartStyle();
  const words = wording.messages.charts;
  const ids = plainId(useId());
  const frame = useMemo(
    (): WeightChartFrame => ({
      width,
      height,
      left: 0,
      right: SIZES.weightAxis,
      top: SIZES.weightTop,
      bottom: SIZES.weightFoot,
      tickRoom: SIZES.weightTickRoom,
      badgeRoom: SIZES.weightBadgeRoom,
      latestRoom: SIZES.weightDot + SIZES.dayLineHalo,
    }),
    [width, height],
  );
  const plot = useMemo(
    () => weightChartPlotOf(input, frame, curve),
    [input, frame, curve],
  );
  const points = useMemo(() => linePointsOf(input.days), [input.days]);
  const scales = useMemo(
    () => weightChartScalesOf(input, frame),
    [input, frame],
  );
  const positions = useMemo(
    () => input.days.map((day) => scales.x(day.date)),
    [input.days, scales],
  );
  const [chosen, setChosen] = useState<number | null>(null);
  const index =
    chosen === null
      ? null
      : Math.min(chosen, Math.max(0, positions.length - 1));
  const reader = pointReader({ positions, index, choose: setChosen });
  const choosePointed = (event: PointerEvent<HTMLElement>): void => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    const badge = plot.milestones.find(
      (milestone) =>
        Math.hypot(milestone.x - x, milestone.y - y) <=
        SIZES.weightBadge + SIZES.weightBadgeRing,
    );
    const badgeIndex =
      badge === undefined
        ? -1
        : input.days.findIndex(
            (day) => day.date.getTime() === badge.date.getTime(),
          );
    setChosen(badgeIndex >= 0 ? badgeIndex : pointedIndex(positions, event));
  };
  const active = index === null ? undefined : input.days[index];
  const activeX = index === null ? null : (positions[index] ?? null);
  const activeValue =
    active === undefined ? null : lineValueOn(points, active.date);
  const activeY = activeValue === null ? null : scales.y(activeValue);
  const onBadge =
    active !== undefined &&
    plot.milestones.some(
      (milestone) => milestone.on.getTime() === active.date.getTime(),
    );
  const read =
    active ?? input.days[input.days.findLastIndex((day) => day.trend !== null)];
  return (
    <div
      className={styles["field"]}
      data-pointing={active !== undefined}
      style={{ "--plot-height": pixels(height) } as CSSProperties}
    >
      <svg
        className={styles["svg"]}
        width={width}
        height={height}
        viewBox={`0 0 ${String(width)} ${String(height)}`}
        aria-hidden="true"
        data-part="weight-chart"
      >
        {activeX !== null && (
          <g data-part="weight-cursor">
            <line
              className={styles["cursor"]}
              x1={activeX}
              x2={activeX}
              y1={plot.plotTop}
              y2={plot.plotBottom}
            />
          </g>
        )}
        <Marks
          plot={plot}
          hatchId={`${ids}-hatch`}
          clipId={`${ids}-clip`}
          width={width}
          height={height}
        />
        {activeX !== null && activeY !== null && !onBadge && (
          <circle
            className={styles["dot"]}
            cx={activeX}
            cy={activeY}
            r={SIZES.weightDot}
            data-part="weight-cursor-dot"
          />
        )}
        {plot.latest !== null && (
          <circle
            className={styles["latest"]}
            cx={plot.latest.x}
            cy={plot.latest.y}
            r={SIZES.weightDot}
            data-part="weight-latest"
          />
        )}
      </svg>
      <div
        className={styles["reader"]}
        aria-label={words.dayByDay(title)}
        aria-describedby={summaryId}
        aria-valuetext={
          read === undefined
            ? undefined
            : words.reading(read.title, read.lines.join(", "))
        }
        style={{ width: pixels(width), height: pixels(height) }}
        {...reader}
        onPointerMove={choosePointed}
        onPointerDown={choosePointed}
        onPointerLeave={(event) => {
          if (event.pointerType !== "touch") {
            setChosen(null);
          }
        }}
      />
      {active !== undefined && activeX !== null && (
        <ChartTooltip
          lead={active.title}
          value={active.lines[0] ?? ""}
          detail={
            active.lines.length > 1
              ? active.lines.slice(1).join(" · ")
              : undefined
          }
          wraps
          x={activeX}
          y={activeY ?? plot.plotTop}
          plotWidth={width}
        />
      )}
    </div>
  );
}

export function WeightPlanChart({
  title,
  summary,
  input,
  empty,
  emptyMessage,
  info,
  aside,
}: WeightPlanChartProps): ReactElement {
  const titleId = useId();
  const summaryId = useId();
  const { metrics } = useChartStyle();
  const [area, size] = useElementSize({
    width: metrics.fallbackWidth,
    height: SIZES.weightPlotLeast,
  });
  const height = Math.max(SIZES.weightPlotLeast, size.height);
  return (
    <figure
      className={styles["chart"]}
      aria-labelledby={titleId}
      data-part="weight-figure"
    >
      <figcaption className={styles["caption"]}>
        <RevealHeading
          title={title}
          titleId={titleId}
          level="h2"
          figures={[]}
          spoken={[]}
          infoLabel={info.label}
          info={info.text}
        />
        {aside}
        <span id={summaryId} className={styles["summary"]}>
          {summary}
        </span>
      </figcaption>
      <div ref={area} className={styles["plot"]}>
        {empty ? (
          <EmptySurface message={emptyMessage} size="sm" />
        ) : size.width <= 0 ? null : (
          <Plot
            title={title}
            summaryId={summaryId}
            input={input}
            width={size.width}
            height={height}
          />
        )}
      </div>
    </figure>
  );
}
