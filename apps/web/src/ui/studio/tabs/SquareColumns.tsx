import type { CSSProperties, ReactElement, ReactNode } from "react";
import { studioShares, studioTabsSizesPx } from "../../../style";
import { useNarrowViewport } from "../../AppShell/use-narrow-viewport";
import { ChartTooltip, type ChartInsight } from "../../charts/ChartFrame";
import { useActivePoint } from "../../charts/use-active-point";
import { useChartStyle } from "../../charts/use-chart-style";
import { useChartWidth } from "../../charts/use-chart-width";
import { EmptySurface } from "../../EmptySurface/EmptySurface";
import type { MatrixMark } from "../chart-marks";
import marks from "../chart-marks.module.css";
import { slotCenters, slotWidth } from "../column-slots";
import { fittedSquaresOf, useRowPlot } from "./row-plot";
import { filledSharesOf, squarePitchOf } from "./square-stacks";
import styles from "./SquareColumns.module.css";
import type { FigureChip } from "./FigureChips";
import { StudioFigure } from "../StudioFigure";
import type { TrackColumn } from "../TrackColumns";

export interface SquareColumn extends TrackColumn {
  readonly mark: MatrixMark;
}

export interface SquareColumnsProps {
  title: string;
  summary: string;
  lines?: readonly string[] | undefined;
  chips?: readonly FigureChip[] | undefined;
  columns: readonly SquareColumn[];
  step: number;
  rows: number;
  target?: number | undefined;
  names: "columns" | "ends";
  insight?: ChartInsight | undefined;
  markedKey?: string | undefined;
  inProgressLabel?: string;
  emptyMessage: string;
  aside?: ReactNode;
  shape?: "square" | "dot";
  by?: "week" | "night";
}

interface PlotProps extends Pick<
  SquareColumnsProps,
  | "title"
  | "columns"
  | "step"
  | "rows"
  | "target"
  | "names"
  | "markedKey"
  | "inProgressLabel"
  | "shape"
  | "by"
> {
  summaryId: string;
  width: number;
}

const LEAST_COLUMNS = 2;

function Squares({
  column,
  step,
  rows,
}: {
  column: SquareColumn;
  step: number;
  rows: number;
}): ReactElement {
  return (
    <span className={styles["squares"]}>
      {filledSharesOf(column.value, step, rows).map((share, index) => (
        <span key={index} className={styles["square"]}>
          {share > 0 && (
            <span
              className={`${marks["mark"] ?? ""} ${styles["fill"] ?? ""}`}
              data-mark={column.mark}
              data-part="filled-square"
              style={{ "--share": String(share) } as CSSProperties}
            />
          )}
        </span>
      ))}
    </span>
  );
}

function ColumnNames({
  column,
  short,
  inProgressLabel,
}: {
  column: SquareColumn;
  short: boolean;
  inProgressLabel: string | undefined;
}): ReactElement {
  return (
    <>
      <span className={styles["value"]}>{column.valueLabel}</span>
      <span className={styles["label"]}>
        {short ? (column.shortLabel ?? column.label) : column.label}
        {column.state === "in-progress" && inProgressLabel !== undefined && (
          <span className={styles["progress"]}>{inProgressLabel}</span>
        )}
      </span>
    </>
  );
}

function Plot({
  title,
  columns,
  step,
  rows,
  target,
  names,
  markedKey,
  inProgressLabel,
  shape = "square",
  by = "week",
  summaryId,
  width,
}: PlotProps): ReactElement {
  const words = useChartStyle().wording.messages.charts;
  const onPhone = useNarrowViewport();
  const slot = slotWidth(columns.length, width, 0);
  const rowPlot = useRowPlot();
  const fitted =
    rowPlot === null
      ? null
      : fittedSquaresOf(rowPlot, rows, slot, studioTabsSizesPx.columnFoot);
  const pitch = squarePitchOf(rows, slot);
  const gap =
    fitted?.gap ??
    Math.max(
      studioTabsSizesPx.squareGapLeast,
      Math.round(pitch * studioShares.matrixGap),
    );
  const cell = fitted?.cell ?? pitch - gap;
  const centers = slotCenters(columns.length, width, 0);
  const { index, reader } = useActivePoint(centers);
  const active = index === null ? undefined : columns[index];
  const read = active ?? columns.at(-1);
  const named = names === "columns";
  return (
    <>
      <div
        className={styles["columns"]}
        data-shape={shape}
        data-fitted={fitted !== null || undefined}
        aria-hidden="true"
        style={
          {
            "--cell": `${String(cell)}px`,
            "--gap": `${String(gap)}px`,
            "--corner": `${String(cell * studioShares.matrixCorner)}px`,
            ...(fitted === null
              ? {}
              : { "--plot-height": `${String(fitted.height)}px` }),
          } as CSSProperties
        }
      >
        {columns.map((column) => (
          <div
            key={column.key}
            className={styles["column"]}
            data-part="square-column"
            data-state={column.state ?? "plain"}
            data-active={column === active}
          >
            {column.key === markedKey && (
              <span className={styles["marker"]} data-part="insight-marker" />
            )}
            <Squares column={column} step={step} rows={rows} />
            {named && (
              <ColumnNames
                column={column}
                short={onPhone || slot < studioTabsSizesPx.squareWeek}
                inProgressLabel={inProgressLabel}
              />
            )}
          </div>
        ))}
        {target !== undefined && (
          <span
            className={styles["target"]}
            data-part="target-line"
            style={
              {
                "--above": String(Math.max(0, rows - target)),
                "--below": String(Math.min(rows, Math.max(0, target))),
              } as CSSProperties
            }
          />
        )}
      </div>
      {!named && (
        <p className={styles["ends"]} aria-hidden="true">
          <span>{columns[0]?.label}</span>
          <span>{columns.at(-1)?.label}</span>
        </p>
      )}
      <div
        className={styles["reader"]}
        aria-label={
          by === "night"
            ? words.dayByDay(title)
            : named
              ? words.weekByWeek(title)
              : words.barByBar(title)
        }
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
          y={0}
          plotWidth={width}
        />
      )}
    </>
  );
}

export function SquareColumns({
  title,
  summary,
  lines,
  chips,
  columns,
  insight,
  emptyMessage,
  aside,
  ...plot
}: SquareColumnsProps): ReactElement {
  const [area, width] = useChartWidth();
  return (
    <StudioFigure
      title={title}
      summary={summary}
      lines={lines}
      chips={chips}
      insight={insight}
      aside={aside}
    >
      {(summaryId) => (
        <div ref={area} className={styles["plot"]}>
          {columns.length >= LEAST_COLUMNS ? (
            <Plot
              {...plot}
              title={title}
              columns={columns}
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
