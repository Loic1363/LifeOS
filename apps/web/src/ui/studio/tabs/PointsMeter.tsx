import { useRef, type CSSProperties, type ReactElement } from "react";
import { studioTabsMotionMs, studioTabsRadiiPx } from "../../../style";
import type { MatrixMark } from "../chart-marks";
import marks from "../chart-marks.module.css";
import styles from "./PointsMeter.module.css";
import { GROWN_ATTRIBUTE, useBarGrowth } from "./use-bar-growth";

export interface PointsMeterProps {
  share: number;
  reading: string;
  mark?: MatrixMark;
}

export function PointsMeter({
  share,
  reading,
  mark = "social-four",
}: PointsMeterProps): ReactElement {
  const field = useRef<HTMLDivElement>(null);
  useBarGrowth(field, {
    side: "left",
    step: studioTabsMotionMs.figureStep,
    corner: studioTabsRadiiPx.meter,
    replayKey: String(share),
  });
  const clamped = Math.min(1, Math.max(0, share));
  return (
    <div
      ref={field}
      className={styles["meter"]}
      role="img"
      aria-label={reading}
      data-part="points-meter"
    >
      <span
        className={`${marks["mark"] ?? ""} ${styles["fill"] ?? ""}`}
        data-mark={mark}
        {...{ [GROWN_ATTRIBUTE]: 0 }}
        style={{ "--share": String(clamped) } as CSSProperties}
      />
    </div>
  );
}
