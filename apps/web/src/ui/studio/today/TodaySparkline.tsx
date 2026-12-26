import type { ReactElement } from "react";
import { SPARKLINE_VIEW, sparklineModel } from "../../charts/sparkline-model";
import styles from "./today-parts.module.css";

export function TodaySparkline({
  values,
}: {
  readonly values: readonly number[];
}): ReactElement | null {
  const model = sparklineModel(values);
  if (!model.drawn) {
    return null;
  }
  return (
    <svg
      className={styles["sparkline"]}
      data-part="sparkline"
      viewBox={`0 0 ${String(SPARKLINE_VIEW)} ${String(SPARKLINE_VIEW)}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path className={styles["sparkLine"]} d={model.line} />
    </svg>
  );
}
