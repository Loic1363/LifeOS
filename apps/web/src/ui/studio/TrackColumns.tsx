import type { CSSProperties, ReactElement } from "react";
import { studioSizesPx } from "../../style";
import { useNarrowViewport } from "../AppShell/use-narrow-viewport";
import type { ChartLimit } from "../charts/bar-chart-model";
import { ChartTooltip, type ChartInsight } from "../charts/ChartFrame";
import { useActivePoint } from "../charts/use-active-point";
import { useChartStyle } from "../charts/use-chart-style";
import { useChartWidth } from "../charts/use-chart-width";
import { EmptySurface } from "../EmptySurface/EmptySurface";
import { labelsFit, shareOf, slotCenters, slotWidth } from "./column-slots";
import { isCrossedByLimit, limitSideOf } from "./limit-place";
import { StudioFigure } from "./StudioFigure";
import styles from "./TrackColumns.module.css";

export interface TrackColumn {
  readonly key: string;
  readonly label: string;
  readonly shortLabel?: string;
  readonly title: string;
  readonly value: number;
  readonly valueLabel: string;
  readonly valueText: string;
  readonly detail?: string | undefined;
  readonly state?: "highlighted" | "in-progress" | undefined;
}

export interface TrackColumnsProps {
  title: string;
  summary: string;
  note?: string | undefined;
  columns: readonly TrackColumn[];
  limit?: ChartLimit | undefined;
  insight?: ChartInsight | undefined;
  markedKey?: string | undefined;
  inProgressLabel: string;
  emptyMessage: string;
}

interface PlotProps extends Omit<
  TrackColumnsProps,
  "summary" | "note" | "insight" | "emptyMessage"
> {
  summaryId: string;
  width: number;
}

const LEAST_COLUMNS = 2;

function shareStyle(value: number): CSSProperties {
  return { "--share": String(value) } as CSSProperties;
}

function Plot({
  title,
  summaryId,
  columns,
  limit,
  markedKey,
  inProgressLabel,
  width,
}: PlotProps): ReactElement {
  const { wording, metrics } = useChartStyle();
  const words = wording.messages.charts;
  const onPhone = useNarrowViewport();
  const gap = onPhone ? studioSizesPx.columnGapPhone : studioSizesPx.columnGap;
  const centers = slotCenters(columns.length, width, gap);
  const { index, reader } = useActivePoint(centers);
  const active = index === null ? undefined : columns[index];
  const read = active ?? columns.at(-1);
  const highest = Math.max(
    limit?.value ?? 0,
    ...columns.map((column) => column.value),
  );
  const everyLabel = labelsFit(
    columns.map((column) => column.valueLabel),
    slotWidth(columns.length, width, gap),
    metrics.tickCharacter,
  );
  return (
    <>
      <div className={styles["columns"]} aria-hidden="true">
        {columns.map((column) => (
          <div
            key={column.key}
            className={styles["column"]}
            data-part="column"
            data-state={column.state ?? "plain"}
            data-active={column === active}
            style={shareStyle(shareOf(column.value, highest))}
          >
            <div className={styles["track"]}>
              {column.key === markedKey && (
                <span className={styles["marker"]} data-part="insight-marker" />
              )}
              {column.value > 0 && <span className={styles["fill"]} />}
              {(everyLabel || column.state === "highlighted") && (
                <span
                  className={styles["value"]}
                  data-alone={!everyLabel}
                  data-crossed={isCrossedByLimit(
                    column.value,
                    limit?.value,
                    highest,
                  )}
                >
                  {column.valueLabel}
                </span>
              )}
            </div>
            <span className={styles["label"]}>
              {onPhone ? (column.shortLabel ?? column.label) : column.label}
              {column.state === "in-progress" && (
                <span className={styles["progress"]}>{inProgressLabel}</span>
              )}
            </span>
          </div>
        ))}
        {limit !== undefined && (
          <div className={styles["limitArea"]}>
            <span
              className={styles["limit"]}
              data-part="limit"
              data-side={limitSideOf(
                columns.map((column) => column.value),
                limit.value,
                highest,
              )}
              style={shareStyle(shareOf(limit.value, highest))}
            >
              <span className={styles["limitLabel"]}>{limit.label}</span>
            </span>
          </div>
        )}
      </div>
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
      {active !== undefined && index !== null && (
        <ChartTooltip
          lead={active.title}
          value={active.valueText}
          x={centers[index] ?? 0}
          y={studioSizesPx.columnRoom}
          plotWidth={width}
        />
      )}
    </>
  );
}

export function TrackColumns({
  summary,
  note,
  insight,
  emptyMessage,
  ...plot
}: TrackColumnsProps): ReactElement {
  const [area, width] = useChartWidth();
  return (
    <StudioFigure
      title={plot.title}
      summary={summary}
      note={note}
      insight={insight}
    >
      {(summaryId) => (
        <div ref={area} className={styles["plot"]}>
          {plot.columns.length < LEAST_COLUMNS ? (
            <EmptySurface message={emptyMessage} />
          ) : (
            <Plot {...plot} summaryId={summaryId} width={width} />
          )}
        </div>
      )}
    </StudioFigure>
  );
}
