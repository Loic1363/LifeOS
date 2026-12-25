import type { CSSProperties, ReactElement } from "react";
import { studioTabsSizesPx } from "../../../style";
import { useWholeColumns } from "../../charts/use-whole-columns";
import { newestColumns } from "../../charts/whole-columns";
import marks from "../chart-marks.module.css";
import styles from "./MiniBars.module.css";

export interface TabBar {
  readonly key: string;
  readonly value: number;
  readonly strong: boolean;
}

export interface MiniBarsProps {
  bars: readonly TabBar[];
  keep?: "newest" | "first";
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
}: MiniBarsProps): ReactElement {
  const [room, fitting] = useWholeColumns(BAR_COLUMN);
  const shown = keptBars(bars, fitting, keep);
  const highest = Math.max(0, ...shown.map(({ value }) => value));
  return (
    <span ref={room} className={styles["room"]} aria-hidden="true">
      <span className={styles["bars"]} data-part="mini-bars">
        {shown.map(({ key, value, strong }, column) => (
          <span key={key} className={styles["slot"]}>
            <span
              className={`${marks["mark"] ?? ""} ${styles["bar"] ?? ""}`}
              data-mark={
                value <= 0 ? "zero" : strong ? "social-four" : "social-three"
              }
              data-part="mini-bar"
              data-wave-step={column}
              style={
                {
                  "--share": String(highest <= 0 ? 0 : value / highest),
                  "--wave-step": String(column),
                } as CSSProperties
              }
            />
          </span>
        ))}
      </span>
    </span>
  );
}
