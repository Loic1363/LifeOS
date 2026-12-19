import type { ReactElement, ReactNode } from "react";
import { EmptySurface } from "../EmptySurface/EmptySurface";
import {
  barChartModel,
  type BarChartModel,
  type ChartBar,
  type ChartLimit,
} from "./bar-chart-model";
import { ChartAxes, ReferenceLine } from "./ChartAxes";
import { ChartFrame, ChartTooltip, type ChartInsight } from "./ChartFrame";
import type { ChartSize } from "./chart-geometry";
import styles from "./charts.module.css";
import { useActivePoint } from "./use-active-point";
import { useChartStyle } from "./use-chart-style";
import { useChartWidth } from "./use-chart-width";

export interface BarChartProps {
  title: string;
  summary: string;
  bars: readonly ChartBar[];
  limit?: ChartLimit;
  size?: ChartSize;
  emptyMessage?: string;
  aside?: ReactNode;
  note?: string;
  insight?: ChartInsight | undefined;
  markedKey?: string | undefined;
  formatTick?: (value: number) => string;
}

interface PlotProps {
  model: BarChartModel;
  title: string;
  summaryId: string;
  limit: ChartLimit | undefined;
  markedKey: string | undefined;
  formatTick: (value: number) => string;
}

function BarPlot({
  model,
  title,
  summaryId,
  limit,
  markedKey,
  formatTick,
}: PlotProps): ReactElement {
  const { metrics: chartMetricsPx, wording } = useChartStyle();
  const words = wording.messages.charts;
  const { box, bars } = model;
  const { index, reader } = useActivePoint(bars.map((bar) => bar.center));
  const active = index === null ? undefined : bars[index];
  const read = active ?? bars.at(-1);
  const marked = bars.find((bar) => bar.key === markedKey);
  const tickBottom = (marked?.y ?? 0) - chartMetricsPx.insightTickGap;

  return (
    <>
      <svg
        className={styles["canvas"]}
        viewBox={`0 0 ${String(box.outerWidth)} ${String(box.outerHeight)}`}
        aria-hidden="true"
      >
        <ChartAxes
          box={box}
          valueTicks={model.valueTicks}
          labels={bars
            .filter((bar) => bar.labelled)
            .map((bar) => ({ key: bar.key, x: bar.center, label: bar.label }))}
          formatTick={formatTick}
        />
        {bars.map((bar) =>
          bar.plottedSegments.length === 0 ? (
            <rect
              key={bar.key}
              className={styles["bar"]}
              data-part="bar"
              data-emphasis={bar.emphasized}
              data-active={bar === active}
              x={bar.x}
              y={bar.y}
              width={bar.width}
              height={bar.height}
              rx={Math.min(chartMetricsPx.barRadius, bar.height)}
            />
          ) : (
            <g key={bar.key} data-part="bar" data-active={bar === active}>
              {bar.plottedSegments.map((segment) => (
                <rect
                  key={segment.key}
                  className={styles["segment"]}
                  data-part="segment"
                  data-tone={segment.tone}
                  x={bar.x}
                  y={segment.y}
                  width={bar.width}
                  height={segment.height}
                />
              ))}
            </g>
          ),
        )}
        {model.limitY !== null && limit !== undefined && (
          <ReferenceLine
            box={box}
            y={model.limitY}
            label={limit.label}
            labelY={model.limitLabelY ?? undefined}
          />
        )}
        {marked !== undefined && (
          <line
            className={styles["insightTick"]}
            data-part="insight-marker"
            x1={marked.center}
            x2={marked.center}
            y1={tickBottom}
            y2={tickBottom - chartMetricsPx.insightTick}
          />
        )}
      </svg>
      <div
        className={styles["reader"]}
        aria-label={words.barByBar(title)}
        aria-describedby={summaryId}
        aria-valuetext={
          read === undefined
            ? undefined
            : words.reading(read.title, read.valueText)
        }
        {...reader}
      />
      {active !== undefined && (
        <ChartTooltip
          lead={active.title}
          value={active.valueText}
          x={active.center}
          y={active.y}
          plotWidth={box.outerWidth}
        />
      )}
    </>
  );
}

export function BarChart({
  title,
  summary,
  bars,
  limit,
  size = "md",
  emptyMessage,
  aside,
  note,
  insight,
  markedKey,
  formatTick = String,
}: BarChartProps): ReactElement {
  const [plot, width] = useChartWidth();
  const style = useChartStyle();
  const model = barChartModel({ bars, limit, width, size, style });
  return (
    <ChartFrame
      title={title}
      summary={summary}
      insight={insight}
      aside={aside}
      note={note}
    >
      {(summaryId) => (
        <div ref={plot} className={styles["plot"]} data-size={size}>
          {model === null ? (
            <EmptySurface
              message={
                emptyMessage ?? style.wording.messages.charts.notEnoughData
              }
              size={size}
            />
          ) : (
            <BarPlot
              model={model}
              title={title}
              summaryId={summaryId}
              limit={limit}
              markedKey={markedKey}
              formatTick={formatTick}
            />
          )}
        </div>
      )}
    </ChartFrame>
  );
}
