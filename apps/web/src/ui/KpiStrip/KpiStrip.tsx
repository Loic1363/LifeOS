import type { ReactElement } from "react";
import { DeltaBadge, type KpiDelta } from "../DeltaBadge/DeltaBadge";
import styles from "./KpiStrip.module.css";

export type KpiTone = "positive" | "negative" | "neutral";

export interface KpiStripItem {
  label: string;
  value: string;
  tone?: KpiTone;
  unit?: string;
  secondary?: string;
  delta?: KpiDelta;
  comparison?: string;
}

export interface KpiStripProps {
  label: string;
  items: readonly KpiStripItem[];
}

export function KpiStrip({ label, items }: KpiStripProps): ReactElement {
  return (
    <dl className={styles["strip"]} aria-label={label}>
      {items.map((item) => (
        <div key={item.label} className={styles["item"]}>
          <dt className={styles["label"]}>{item.label}</dt>
          <dd className={styles["figure"]}>
            <span className={styles["value"]} data-tone={item.tone}>
              {item.value}
            </span>
            {item.unit !== undefined && (
              <span className={styles["unit"]}>{item.unit}</span>
            )}
            {item.secondary !== undefined && (
              <span className={styles["secondary"]}>{item.secondary}</span>
            )}
          </dd>
          {(item.delta !== undefined || item.comparison !== undefined) && (
            <dd className={styles["footer"]}>
              {item.delta !== undefined && <DeltaBadge delta={item.delta} />}
              {item.comparison !== undefined && (
                <span className={styles["comparison"]}>{item.comparison}</span>
              )}
            </dd>
          )}
        </div>
      ))}
    </dl>
  );
}
