import type { ReactElement, ReactNode } from "react";
import type { InsightsSpan } from "./insights-view";
import styles from "./insights.module.css";

export interface InsightsLayout {
  readonly span: InsightsSpan;
  readonly columns: "one" | "two";
}

export interface InsightsColumnsProps {
  layout: InsightsLayout;
  rail: ReactNode;
  children: ReactNode;
}

export function InsightsColumns({
  layout,
  rail,
  children,
}: InsightsColumnsProps): ReactElement {
  return (
    <div className={styles["columns"]} data-span={layout.span}>
      <div className={styles["main"]}>{children}</div>
      <div className={styles["rail"]}>{rail}</div>
    </div>
  );
}
