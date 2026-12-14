import type { ReactElement } from "react";
import { segmentFills } from "./segment-fills";
import styles from "./SegmentedMeter.module.css";

export interface SegmentedMeterProps {
  readonly label: string;
  readonly value: number | null;
  readonly maximum: number;
  readonly segments: number;
  readonly valueText?: string;
  readonly size?: "md" | "sm";
}

export function SegmentedMeter({
  label,
  value,
  maximum,
  segments,
  valueText,
  size = "md",
}: SegmentedMeterProps): ReactElement {
  const fills = segmentFills(value ?? 0, maximum, segments);
  return (
    <div
      className={styles["meter"]}
      data-size={size}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={maximum}
      {...(value === null
        ? {}
        : {
            "aria-valuenow": Math.min(maximum, Math.max(0, value)),
            ...(valueText === undefined ? {} : { "aria-valuetext": valueText }),
          })}
    >
      {fills.map((fill, index) => (
        <span
          key={index}
          className={styles["segment"]}
          data-fill={fill === 1 ? "full" : fill === 0 ? "empty" : "part"}
          style={{ ["--segment-fill" as string]: String(fill) }}
        />
      ))}
    </div>
  );
}
