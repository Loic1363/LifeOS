import type { CSSProperties, ReactElement, ReactNode } from "react";
import { studioShares, studioSizesPx, studioTabsSizesPx } from "../../style";
import { useNarrowViewport } from "../AppShell/use-narrow-viewport";
import { ChartTooltip, type ChartInsight } from "../charts/ChartFrame";
import { useActivePoint } from "../charts/use-active-point";
import { useChartStyle } from "../charts/use-chart-style";
import { useChartWidth } from "../charts/use-chart-width";
import { newestColumns, wholeColumnsIn } from "../charts/whole-columns";
import { EmptySurface } from "../EmptySurface/EmptySurface";
import type { FigureChip } from "./tabs/FigureChips";
import marks from "./chart-marks.module.css";
import { dotLayoutOf, dotsOf, fullColumnOf } from "./dot-stacks";
import styles from "./DotColumns.module.css";
import { MarkLegend, type MarkLegendProps } from "./MarkLegend";
import { StudioFigure } from "./StudioFigure";
import type { TrackColumn } from "./TrackColumns";

export interface DotColumnsProps {
  title: string;
  summary: string;
  note?: string | undefined;
  columns: readonly TrackColumn[];
  limit?: number | undefined;
  legend?: MarkLegendProps | undefined;
  lines?: readonly string[] | undefined;
  chips?: readonly FigureChip[] | undefined;
  aside?: ReactNode;
  inTabs?: boolean;
  insight?: ChartInsight | undefined;
  markedKey?: string | undefined;
  inProgressLabel: string;
  emptyMessage: string;
}

interface PlotProps extends Pick<
  DotColumnsProps,
  "title" | "columns" | "limit" | "markedKey" | "inProgressLabel" | "inTabs"
> {
  summaryId: string;
  width: number;
}

const LEAST_COLUMNS = 2;

function Plot({
  title,
  columns,
  limit,
  markedKey,
  inProgressLabel,
  inTabs = false,
  summaryId,
  width,
}: PlotProps): ReactElement {
  const words = useChartStyle().wording.messages.charts;
  const onPhone = useNarrowViewport();
  const compact =
    onPhone || (inTabs && width < columns.length * studioTabsSizesPx.dotWeek);
  const sizes = inTabs ? studioTabsSizesPx : studioSizesPx;
  const gap = compact ? studioSizesPx.columnGapPhone : studioSizesPx.columnGap;
  const leastSlot = compact ? sizes.dotSlotPhone : sizes.dotSlot;
  const shown = newestColumns(
    columns,
    wholeColumnsIn({ width, column: leastSlot, gap }),
  );
  const { pitch, slots, centers } = dotLayoutOf(
    shown.map(({ value }) => value),
    limit,
    {
      width,
      gap,
      leastSlot,
      largestPitch: sizes.dotPitch,
      height: sizes.dots,
    },
  );
  const { index, reader } = useActivePoint(centers);
  const active = index === null ? undefined : shown[index];
  const read = active ?? shown.at(-1);
  return (
    <>
      <div
        className={styles["columns"]}
        aria-hidden="true"
        style={
          {
            "--pitch": `${String(pitch)}px`,
            "--dot": `${String(Math.max(1, Math.round(pitch * studioShares.dot)))}px`,
            "--rows": String(fullColumnOf(limit)),
            "--column-gap": `${String(gap)}px`,
          } as CSSProperties
        }
      >
        {shown.map((column, place) => (
          <div
            key={column.key}
            className={styles["column"]}
            style={
              { "--slot": `${String(slots[place] ?? 0)}px` } as CSSProperties
            }
            data-part="dot-column"
            data-state={column.state ?? "plain"}
            data-active={column === active}
          >
            {column.key === markedKey && (
              <span className={styles["marker"]} data-part="insight-marker" />
            )}
            <div className={styles["dots"]}>
              {dotsOf(column.value, limit).map((mark, dot) => (
                <span key={dot} className={styles["place"]}>
                  <span
                    className={`${marks["mark"] ?? ""} ${styles["dot"] ?? ""}`}
                    data-mark={mark}
                  />
                </span>
              ))}
            </div>
            <span className={styles["value"]}>{column.valueLabel}</span>
            <span className={styles["label"]}>
              {compact ? (column.shortLabel ?? column.label) : column.label}
              {column.state === "in-progress" && (
                <span className={styles["progress"]}>{inProgressLabel}</span>
              )}
            </span>
          </div>
        ))}
      </div>
      <div
        className={styles["reader"]}
        aria-label={words.weekByWeek(title)}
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
          wraps={inTabs}
          x={centers[index] ?? 0}
          y={studioSizesPx.columnRoom}
          plotWidth={width}
        />
      )}
    </>
  );
}

export function DotColumns({
  title,
  summary,
  note,
  columns,
  legend,
  lines,
  chips,
  aside,
  insight,
  emptyMessage,
  ...plot
}: DotColumnsProps): ReactElement {
  const [area, width] = useChartWidth();
  const drawn = columns.length >= LEAST_COLUMNS;
  return (
    <StudioFigure
      title={title}
      summary={summary}
      note={note}
      lines={lines}
      chips={chips}
      insight={insight}
      aside={drawn && legend !== undefined ? <MarkLegend {...legend} /> : aside}
    >
      {(summaryId) => (
        <div ref={area} className={styles["plot"]}>
          {drawn ? (
            <Plot
              {...plot}
              title={title}
              columns={columns}
              summaryId={summaryId}
              width={width}
            />
          ) : (
            <EmptySurface message={emptyMessage} />
          )}
        </div>
      )}
    </StudioFigure>
  );
}
