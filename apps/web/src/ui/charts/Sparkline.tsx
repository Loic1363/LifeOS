import type { ReactElement } from "react";
import { SPARKLINE_VIEW, sparklineModel } from "./sparkline-model";
import styles from "./Sparkline.module.css";

export interface SparklineProps {
  readonly summary: string;
  readonly values: readonly number[];
}

export function Sparkline({ summary, values }: SparklineProps): ReactElement {
  const model = sparklineModel(values);
  return (
    <div className={styles["sparkline"]} role="img" aria-label={summary}>
      {model.drawn && (
        <>
          <svg
            className={styles["plot"]}
            viewBox={`0 0 ${String(SPARKLINE_VIEW)} ${String(SPARKLINE_VIEW)}`}
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            <path className={styles["area"]} d={model.area} />
            <path className={styles["line"]} d={model.line} />
          </svg>
          <span
            className={styles["end"]}
            style={{
              ["--sparkline-x" as string]: `${String(model.end.xPercent)}%`,
              ["--sparkline-y" as string]: `${String(model.end.yPercent)}%`,
            }}
            aria-hidden="true"
          />
        </>
      )}
    </div>
  );
}
