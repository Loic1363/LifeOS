import type { CSSProperties, ReactElement } from "react";
import { studioSizesPx } from "../../style";
import { ChartTooltip, type ChartInsight } from "../charts/ChartFrame";
import { useActivePoint } from "../charts/use-active-point";
import { useChartStyle } from "../charts/use-chart-style";
import { useChartWidth } from "../charts/use-chart-width";
import { EmptySurface } from "../EmptySurface/EmptySurface";
import { shareOf, slotCenters } from "./column-slots";
import { StudioFigure, type FigureLevel } from "./StudioFigure";
import styles from "./ThinColumns.module.css";

export type ThinSize = "sm" | "tall" | "lg";

export interface ThinColumn {
  readonly key: string;
  readonly title: string;
  readonly value: number | null;
  readonly valueText: string;
  readonly highlighted: boolean;
}

export interface ThinColumnsProps {
  title: string;
  summary: string;
  note?: string | undefined;
  columns: readonly ThinColumn[];
  highest?: number;
  firstLabel?: string;
  lastLabel?: string;
  size?: ThinSize;
  level?: FigureLevel;
  insight?: ChartInsight | undefined;
  markedKey?: string | undefined;
  emptyMessage: string;
}

interface PlotProps {
  title: string;
  columns: readonly ThinColumn[];
  markedKey: string | undefined;
  highest: number | undefined;
  summaryId: string;
  width: number;
}

const LEAST_COLUMNS = 2;

function Plot({
  title,
  columns,
  markedKey,
  highest,
  summaryId,
  width,
}: PlotProps): ReactElement {
  const words = useChartStyle().wording.messages.charts;
  const centers = slotCenters(columns.length, width, studioSizesPx.thinGap);
  const { index, reader } = useActivePoint(centers);
  const active = index === null ? undefined : columns[index];
  const read = active ?? columns.at(-1);
  const top =
    highest ?? Math.max(0, ...columns.map((column) => column.value ?? 0));
  return (
    <>
      <div className={styles["columns"]} aria-hidden="true">
        {columns.map((column) => (
          <span
            key={column.key}
            className={styles["slot"]}
            data-part="thin-column"
            data-highlighted={column.highlighted}
            data-active={column === active}
            data-missing={column.value === null}
            style={
              {
                "--share": String(shareOf(column.value ?? 0, top)),
              } as CSSProperties
            }
          >
            {column.key === markedKey && (
              <span className={styles["marker"]} data-part="insight-marker" />
            )}
            {column.value !== null && <span className={styles["fill"]} />}
          </span>
        ))}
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
          y={0}
          plotWidth={width}
        />
      )}
    </>
  );
}

export function ThinColumns({
  title,
  summary,
  note,
  columns,
  highest,
  firstLabel,
  lastLabel,
  size = "sm",
  level = "section",
  insight,
  markedKey,
  emptyMessage,
}: ThinColumnsProps): ReactElement {
  const [area, width] = useChartWidth();
  const drawn = columns.length >= LEAST_COLUMNS;
  return (
    <StudioFigure
      title={title}
      summary={summary}
      note={note}
      insight={insight}
      level={level}
    >
      {(summaryId) => (
        <div className={styles["frame"]}>
          <div ref={area} className={styles["plot"]} data-size={size}>
            {drawn ? (
              <Plot
                title={title}
                columns={columns}
                markedKey={markedKey}
                highest={highest}
                summaryId={summaryId}
                width={width}
              />
            ) : (
              <EmptySurface message={emptyMessage} size="sm" />
            )}
          </div>
          {drawn && firstLabel !== undefined && (
            <p className={styles["ends"]} aria-hidden="true">
              <span>{firstLabel}</span>
              <span>{lastLabel}</span>
            </p>
          )}
        </div>
      )}
    </StudioFigure>
  );
}
