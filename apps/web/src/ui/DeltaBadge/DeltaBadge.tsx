import { ArrowRightDownIcon } from "@solar-icons/react/linear/arrow-right-down";
import { ArrowRightUpIcon } from "@solar-icons/react/linear/arrow-right-up";
import { MinusIcon } from "@solar-icons/react/linear/minus";
import type { ReactElement } from "react";
import { Icon, type IconGlyph } from "../Icon/Icon";
import styles from "./DeltaBadge.module.css";

export type DeltaDirection = "positive" | "negative" | "neutral";

export type DeltaTrend = "up" | "down" | "flat" | "none";

export interface KpiDelta {
  direction: DeltaDirection;
  label: string;
  trend?: DeltaTrend;
}

export interface DeltaBadgeProps {
  delta: KpiDelta;
}

const DIRECTION_TRENDS: Readonly<Record<DeltaDirection, DeltaTrend>> = {
  positive: "up",
  negative: "down",
  neutral: "flat",
};

const TREND_ICONS: Readonly<Record<DeltaTrend, IconGlyph | null>> = {
  up: ArrowRightUpIcon,
  down: ArrowRightDownIcon,
  flat: MinusIcon,
  none: null,
};

export function DeltaBadge({ delta }: DeltaBadgeProps): ReactElement {
  const trend = delta.trend ?? DIRECTION_TRENDS[delta.direction];
  const glyph = TREND_ICONS[trend];
  return (
    <span
      className={styles["delta"]}
      data-delta="badge"
      data-direction={delta.direction}
      data-trend={trend}
    >
      {glyph !== null && <Icon glyph={glyph} size="sm" />}
      {delta.label}
    </span>
  );
}
