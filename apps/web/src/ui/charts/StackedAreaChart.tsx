import { useId, type ReactElement } from "react";
import { AreaMarker } from "../AreaMarker/AreaMarker";
import styles from "./StackedAreaChart.module.css";
import {
  stackedAreaModel,
  type StackedAreaLayer,
  type StackedAreaModel,
  type StackedAreaWeek,
} from "./stacked-area-model";
import { useActivePoint } from "./use-active-point";
import { useChartStyle } from "./use-chart-style";
import { useChartWidth } from "./use-chart-width";
import { useWording } from "../wording/WordingProvider";
import type { Wording } from "../../style";

export interface StackedAreaChartProps {
  title: string;
  summary: string;
  emptyMessage: string;
  layers: readonly StackedAreaLayer[];
  weeks: readonly StackedAreaWeek[];
  totalLabel: string;
  isolated?: string | null;
}

interface ReadingProps {
  model: StackedAreaModel;
  layers: readonly StackedAreaLayer[];
  title: string;
  totalLabel: string;
  summaryId: string;
}

function weekText(
  week: StackedAreaWeek,
  total: number,
  layers: readonly StackedAreaLayer[],
  totalLabel: string,
  { messages }: Wording,
): string {
  const parts = layers.map(
    (layer, index) => `${layer.label} ${String(week.values[index] ?? 0)}`,
  );
  return messages.charts.reading(
    week.label,
    [`${totalLabel} ${String(total)}`, ...parts].join(", "),
  );
}

function Reading({
  model,
  layers,
  title,
  totalLabel,
  summaryId,
}: ReadingProps): ReactElement {
  const wording = useWording();
  const { index, reader } = useActivePoint(model.positions);
  const week = index === null ? undefined : model.weeks[index];
  const x = index === null ? undefined : model.positions[index];
  const total = index === null ? 0 : (model.totals[index] ?? 0);
  const { box } = model;
  const towardsEnd = x !== undefined && x > box.outerWidth / 2;
  return (
    <>
      {week !== undefined && x !== undefined && (
        <>
          <svg className={styles["guideLayer"]} aria-hidden="true">
            <line
              className={styles["guide"]}
              x1={x}
              x2={x}
              y1={box.top}
              y2={box.bottom}
            />
          </svg>
          <div
            className={styles["tooltip"]}
            data-align={towardsEnd ? "end" : "start"}
            style={{ left: x, top: box.top }}
            aria-hidden="true"
          >
            <span className={styles["tooltipLead"]}>{week.label}</span>
            <span className={styles["tooltipTotal"]}>
              {totalLabel} {total}
            </span>
            <span className={styles["tooltipRows"]}>
              {layers.map((layer, layerIndex) => (
                <span key={layer.key} className={styles["tooltipRow"]}>
                  <AreaMarker area={layer.area} />
                  <span className={styles["tooltipName"]}>{layer.label}</span>
                  <span className={styles["tooltipPoints"]}>
                    {week.values[layerIndex] ?? 0}
                  </span>
                </span>
              ))}
            </span>
          </div>
        </>
      )}
      <div
        className={styles["reader"]}
        aria-label={wording.messages.charts.weekByWeek(title)}
        aria-describedby={summaryId}
        aria-valuetext={
          week === undefined
            ? undefined
            : weekText(week, total, layers, totalLabel, wording)
        }
        {...reader}
      />
    </>
  );
}

export function StackedAreaChart({
  title,
  summary,
  emptyMessage,
  layers,
  weeks,
  totalLabel,
  isolated = null,
}: StackedAreaChartProps): ReactElement {
  const style = useChartStyle();
  const [plot, width] = useChartWidth();
  const summaryId = useId();
  const model = stackedAreaModel({ layers, weeks, width, style });
  const { metrics } = style;
  return (
    <figure
      className={styles["chart"]}
      data-isolated={isolated !== null}
      aria-label={title}
    >
      <p id={summaryId} className={styles["summary"]}>
        {summary}
      </p>
      <div ref={plot} className={styles["plot"]}>
        {model === null ? (
          <p className={styles["empty"]}>{emptyMessage}</p>
        ) : (
          <>
            <svg className={styles["canvas"]} aria-hidden="true">
              {model.valueTicks.map((tick) => (
                <g key={tick.value}>
                  <line
                    className={styles["gridline"]}
                    x1={model.box.left}
                    x2={model.box.right}
                    y1={tick.y}
                    y2={tick.y}
                  />
                  <text className={styles["valueTick"]} x={0} y={tick.y}>
                    {tick.value}
                  </text>
                </g>
              ))}
              {model.layers.map((layer) => (
                <g
                  key={layer.key}
                  className={styles["layer"]}
                  data-area={layer.area}
                  data-layer={layer.key}
                  data-dimmed={isolated !== null && isolated !== layer.key}
                >
                  <path className={styles["fill"]} d={layer.fill} />
                  <path className={styles["line"]} d={layer.line} />
                </g>
              ))}
              {model.monthTicks.map((tick) => (
                <text
                  key={`${tick.label}-${String(tick.x)}`}
                  className={styles["monthTick"]}
                  x={tick.x}
                  y={model.box.bottom + metrics.axisHeight / 2}
                >
                  {tick.label}
                </text>
              ))}
              <circle
                className={styles["endDot"]}
                cx={model.end.x}
                cy={model.end.y}
                r={metrics.endDotRadius}
              />
              <text
                className={styles["endLabel"]}
                x={model.end.x}
                y={model.end.y - metrics.endDotRadius - metrics.labelGap}
              >
                {model.end.total}
              </text>
            </svg>
            <Reading
              model={model}
              layers={layers}
              title={title}
              totalLabel={totalLabel}
              summaryId={summaryId}
            />
          </>
        )}
      </div>
    </figure>
  );
}
