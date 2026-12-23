import type { CSSProperties, ReactElement } from "react";
import { studioTabsSizesPx } from "../../../style";
import { useWholeColumns } from "../../charts/use-whole-columns";
import { newestColumns } from "../../charts/whole-columns";
import type { MatrixMark } from "../chart-marks";
import marks from "../chart-marks.module.css";
import { placeOf, type NightSpan, type NightStage } from "../night-clock";
import type { StageName } from "../StudioBlock";
import styles from "./SleepMinis.module.css";

const LEVELS_FROM_TOP: readonly StageName[] = ["awake", "rem", "light", "deep"];

const STACK_FROM_TOP: readonly StageName[] = ["awake", "light", "rem", "deep"];

const DAYS_OF_A_WEEK = 7;

function waveStyle(step: number, place: CSSProperties = {}): CSSProperties {
  return { ...place, "--wave-step": String(step) } as CSSProperties;
}

function percent(share: number): string {
  return `${String(share * 100)}%`;
}

export interface PlacedStageSpan {
  readonly stage: StageName;
  readonly from: number;
  readonly length: number;
}

export function stageSpansOf(
  stages: readonly NightStage[],
): readonly PlacedStageSpan[] {
  const total = stages.reduce((sum, { seconds }) => sum + seconds, 0);
  if (total <= 0) {
    return [];
  }
  let from = 0;
  return stages.flatMap(({ stage, seconds }) => {
    if (seconds <= 0) {
      return [];
    }
    const span = { stage, from, length: seconds / total };
    from += span.length;
    return [span];
  });
}

export function MiniStages({
  stages,
}: {
  stages: readonly NightStage[];
}): ReactElement {
  const spans = stageSpansOf(stages);
  return (
    <span
      className={styles["stages"]}
      aria-hidden="true"
      data-part="mini-stages"
    >
      {LEVELS_FROM_TOP.map((level) => (
        <span key={level} className={styles["level"]}>
          {spans
            .filter(({ stage }) => stage === level)
            .map(({ stage, from, length }) => (
              <span
                key={stage}
                className={styles["span"]}
                data-stage={stage}
                data-wave-step={Math.round(from * 10)}
                style={waveStyle(Math.round(from * 10), {
                  "--from": percent(from),
                  "--length": percent(length),
                } as CSSProperties)}
              />
            ))}
        </span>
      ))}
    </span>
  );
}

export interface MiniDay {
  readonly key: string;
  readonly mark: MatrixMark | "outside";
  readonly current: boolean;
}

export interface MiniWeek {
  readonly key: string;
  readonly days: readonly MiniDay[];
}

const MATRIX_COLUMN = {
  column: studioTabsSizesPx.miniCell,
  gap: studioTabsSizesPx.miniCellGap,
} as const;

export function MiniMatrix({
  weeks,
}: {
  weeks: readonly MiniWeek[];
}): ReactElement {
  const [room, fitting] = useWholeColumns(MATRIX_COLUMN);
  const shown = fitting === 0 ? [] : newestColumns(weeks, fitting);
  return (
    <span ref={room} className={styles["room"]} aria-hidden="true">
      <span className={styles["matrix"]} data-part="mini-matrix">
        {shown.map((week, column) => (
          <span key={week.key} className={styles["week"]}>
            {week.days.slice(0, DAYS_OF_A_WEEK).map((day, row) => (
              <span
                key={day.key}
                className={`${marks["mark"] ?? ""} ${styles["day"] ?? ""}`}
                data-mark={day.mark === "outside" ? undefined : day.mark}
                data-outside={day.mark === "outside"}
                data-current={day.current}
                data-wave-step={column + row}
                style={waveStyle(column + row)}
              />
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}

export interface MiniStack {
  readonly key: string;
  readonly stages: readonly NightStage[];
}

const STACK_COLUMN = {
  column: studioTabsSizesPx.miniStack,
  gap: studioTabsSizesPx.miniStackGap,
} as const;

export function MiniStacks({
  nights,
}: {
  nights: readonly MiniStack[];
}): ReactElement {
  const [room, fitting] = useWholeColumns(STACK_COLUMN);
  const shown = fitting === 0 ? [] : newestColumns(nights, fitting);
  return (
    <span ref={room} className={styles["room"]} aria-hidden="true">
      <span className={styles["stacks"]} data-part="mini-stacks">
        {shown.map((night, column) => (
          <span
            key={night.key}
            className={styles["stack"]}
            data-empty={night.stages.length === 0}
          >
            {STACK_FROM_TOP.flatMap((level) =>
              night.stages
                .filter(({ stage, seconds }) => stage === level && seconds > 0)
                .map(({ stage, seconds }) => (
                  <span
                    key={stage}
                    className={styles["piece"]}
                    data-stage={stage}
                    data-wave-step={column}
                    style={waveStyle(column, {
                      "--share": String(seconds),
                    } as CSSProperties)}
                  />
                )),
            )}
          </span>
        ))}
      </span>
    </span>
  );
}

export interface MiniRange {
  readonly key: string;
  readonly span: NightSpan | null;
  readonly late: boolean;
}

export function MiniRanges({
  nights,
  scale,
}: {
  nights: readonly MiniRange[];
  scale: NightSpan;
}): ReactElement {
  return (
    <span
      className={styles["ranges"]}
      aria-hidden="true"
      data-part="mini-ranges"
    >
      {nights.map(({ key, span, late }, row) => (
        <span key={key} className={styles["row"]}>
          {span !== null && (
            <span
              className={styles["range"]}
              data-late={late}
              data-wave-step={row}
              style={waveStyle(row, {
                "--from": percent(placeOf(span.from, scale)),
                "--length": percent(
                  placeOf(span.to, scale) - placeOf(span.from, scale),
                ),
              } as CSSProperties)}
            />
          )}
        </span>
      ))}
    </span>
  );
}
