import { ArrowRightDownIcon } from "@solar-icons/react/linear/arrow-right-down";
import { ArrowRightUpIcon } from "@solar-icons/react/linear/arrow-right-up";
import type { ReactElement, ReactNode } from "react";
import type { DeltaTrend, KpiDelta } from "../DeltaBadge/DeltaBadge";
import { Icon, type IconGlyph } from "../Icon/Icon";
import styles from "./DeltaText.module.css";

export type DeltaTextSize = "md" | "body" | "sm";

export interface DeltaTextProps {
  delta: KpiDelta;
  size?: DeltaTextSize;
  children?: ReactNode;
}

const TREND_ARROWS: Readonly<Record<DeltaTrend, IconGlyph | null>> = {
  up: ArrowRightUpIcon,
  down: ArrowRightDownIcon,
  flat: null,
  none: null,
};

export function DeltaText({
  delta,
  size = "md",
  children,
}: DeltaTextProps): ReactElement {
  const arrow = TREND_ARROWS[delta.trend ?? "none"];
  return (
    <span className={styles["delta"]} data-delta="text" data-size={size}>
      <span
        className={styles["figure"]}
        data-direction={delta.direction}
        data-trend={delta.trend ?? "none"}
      >
        {arrow !== null && <Icon glyph={arrow} size="sm" />}
        {delta.label}
      </span>
      {children !== undefined && (
        <>
          {" "}
          <span className={styles["rest"]}>{children}</span>
        </>
      )}
    </span>
  );
}
