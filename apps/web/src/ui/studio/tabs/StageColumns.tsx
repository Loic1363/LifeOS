import type { CSSProperties, ReactElement, ReactNode } from "react";
import { ChartTooltip } from "../../charts/ChartFrame";
import { useActivePoint } from "../../charts/use-active-point";
import { useChartStyle } from "../../charts/use-chart-style";
import { useChartWidth } from "../../charts/use-chart-width";
import { EmptySurface } from "../../EmptySurface/EmptySurface";
import { slotCenters } from "../column-slots";
import type { NightStage } from "../night-clock";
import type { StageName } from "../StudioBlock";
import { StudioFigure } from "../StudioFigure";
import styles from "./StageColumns.module.css";

export interface StageColumn {
  readonly key: string;
  readonly title: string;
  readonly label: string;
  readonly share: string;
  readonly stages: readonly NightStage[];
  readonly valueText: string;
  readonly current: boolean;
}

export interface StageColumnsProps {
  title: string;
  summary: string;
  columns: readonly StageColumn[];
  aside?: ReactNode;
  emptyMessage: string;
}

const STACK_FROM_TOP: readonly StageName[] = ["awake", "light", "rem", "deep"];

const LEAST_COLUMNS = 2;

function Stack({ column }: { column: StageColumn }): ReactElement {
  return (
    <span className={styles["stack"]} data-empty={column.stages.length === 0}>
      {STACK_FROM_TOP.flatMap((level) =>
        column.stages
          .filter(({ stage, seconds }) => stage === level && seconds > 0)
          .map(({ stage, seconds }) => (
            <span
              key={stage}
              className={styles["piece"]}
              data-stage={stage}
              data-part="stage-piece"
              style={{ "--share": String(seconds) } as CSSProperties}
            />
          )),
      )}
    </span>
  );
}

function Plot({
  title,
  columns,
  summaryId,
  width,
}: {
  title: string;
  columns: readonly StageColumn[];
  summaryId: string;
  width: number;
}): ReactElement {
  const words = useChartStyle().wording.messages.charts;
  const centers = slotCenters(columns.length, width, 0);
  const { index, reader } = useActivePoint(centers);
  const active = index === null ? undefined : columns[index];
  const read = active ?? columns.at(-1);
  return (
    <>
      <div className={styles["columns"]} aria-hidden="true">
        {columns.map((column) => (
          <div
            key={column.key}
            className={styles["column"]}
            data-part="stage-column"
            data-current={column.current}
            data-active={column === active}
          >
            <Stack column={column} />
            <span className={styles["share"]}>{column.share}</span>
            <span className={styles["label"]}>{column.label}</span>
          </div>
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
          wraps
          x={centers[index] ?? 0}
          y={0}
          plotWidth={width}
        />
      )}
    </>
  );
}

export function StageColumns({
  title,
  summary,
  columns,
  aside,
  emptyMessage,
}: StageColumnsProps): ReactElement {
  const [area, width] = useChartWidth();
  return (
    <StudioFigure title={title} summary={summary} aside={aside}>
      {(summaryId) => (
        <div ref={area} className={styles["plot"]}>
          {columns.length >= LEAST_COLUMNS ? (
            <Plot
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
