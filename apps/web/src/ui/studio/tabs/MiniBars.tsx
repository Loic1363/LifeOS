import type { CSSProperties, ReactElement } from "react";
import { studioTabsSizesPx } from "../../../style";
import { useWholeColumns } from "../../charts/use-whole-columns";
import { newestColumns } from "../../charts/whole-columns";
import { roleMarkOf, type BarRole, type MatrixMark } from "../chart-marks";
import marks from "../chart-marks.module.css";
import styles from "./MiniBars.module.css";

export interface TabBar {
  readonly key: string;
  readonly value: number;
  readonly strong: boolean;
  readonly low?: number | undefined;
  readonly role?: BarRole | undefined;
}

export interface MiniBarsProps {
  bars: readonly TabBar[];
  keep?: "newest" | "first";
  tone?: "social" | "area" | "neutral";
  floor?: number | undefined;
  centered?: boolean;
}

const TONE_MARKS = {
  social: { strong: "social-four", regular: "social-three" },
  area: { strong: "area-four", regular: "area-two" },
  neutral: { strong: "ink", regular: "mini-lit" },
} as const;

export interface MiniBarShape {
  readonly base: number;
  readonly share: number;
}

export function miniBarShapeOf(
  { value, low }: Pick<TabBar, "value" | "low">,
  highest: number,
  floor: number,
): MiniBarShape {
  const span = highest - floor;
  if (span <= 0 || value <= floor) {
    return { base: 0, share: 0 };
  }
  const base = low === undefined ? 0 : Math.max(0, (low - floor) / span);
  return { base, share: Math.max(0, (value - floor) / span - base) };
}

export function centeredBarShapeOf(
  value: number,
  values: readonly number[],
): MiniBarShape {
  const up = Math.max(0, ...values);
  const down = Math.max(0, ...values.map((each) => -each));
  const total = up + down;
  if (total === 0) {
    return { base: 0, share: 0 };
  }
  const zero = down / total;
  const share = Math.abs(value) / total;
  return { base: value < 0 ? zero - share : zero, share };
}

export function miniBarMarkOf(
  bar: Pick<TabBar, "strong" | "role">,
  empty: boolean,
  tone: NonNullable<MiniBarsProps["tone"]>,
): MatrixMark {
  if (empty) {
    return "zero";
  }
  if (bar.role !== undefined) {
    return roleMarkOf(bar.role);
  }
  return bar.strong ? TONE_MARKS[tone].strong : TONE_MARKS[tone].regular;
}

const BAR_COLUMN = {
  column: studioTabsSizesPx.miniStack,
  gap: studioTabsSizesPx.miniStackGap,
} as const;

export function keptBars<Bar>(
  bars: readonly Bar[],
  fitting: number,
  keep: "newest" | "first",
): readonly Bar[] {
  if (fitting <= 0) {
    return [];
  }
  return keep === "newest"
    ? newestColumns(bars, fitting)
    : bars.slice(0, Math.max(1, Math.floor(fitting)));
}

export function MiniBars({
  bars,
  keep = "newest",
  tone = "social",
  floor = 0,
  centered = false,
}: MiniBarsProps): ReactElement {
  const [room, fitting] = useWholeColumns(BAR_COLUMN);
  const shown = keptBars(bars, fitting, keep);
  const highest = Math.max(0, ...shown.map(({ value }) => value));
  return (
    <span ref={room} className={styles["room"]} aria-hidden="true">
      <span className={styles["bars"]} data-part="mini-bars">
        {shown.map((bar, column) => {
          const shape = centered
            ? centeredBarShapeOf(
                bar.value,
                shown.map(({ value }) => value),
              )
            : miniBarShapeOf(bar, highest, floor);
          const empty = centered ? bar.value === 0 : bar.value <= 0;
          return (
            <span key={bar.key} className={styles["slot"]}>
              <span
                className={`${marks["mark"] ?? ""} ${styles["bar"] ?? ""}`}
                data-mark={miniBarMarkOf(bar, empty, tone)}
                data-part="mini-bar"
                data-wave-step={column}
                style={
                  {
                    "--share": String(shape.share),
                    "--base": String(shape.base),
                    "--wave-step": String(column),
                  } as CSSProperties
                }
              />
            </span>
          );
        })}
      </span>
    </span>
  );
}
