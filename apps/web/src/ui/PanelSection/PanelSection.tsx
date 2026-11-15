import { useId, type ReactElement, type ReactNode } from "react";
import { AreaMarker, type MarkerArea } from "../AreaMarker/AreaMarker";
import styles from "./PanelSection.module.css";

export interface PanelSectionProps {
  marker: MarkerArea;
  title: string;
  summary?: string;
  anchor?: string;
  error?: string;
  children: ReactNode;
}

export function PanelSection({
  marker,
  title,
  summary,
  anchor,
  error,
  children,
}: PanelSectionProps): ReactElement {
  const titleId = useId();
  return (
    <section
      className={styles["section"]}
      aria-labelledby={titleId}
      data-section={anchor}
    >
      <div className={styles["header"]} data-part="card-header">
        <h3 id={titleId} className={styles["heading"]}>
          <AreaMarker area={marker} />
          {title}
        </h3>
        {summary !== undefined && summary !== "" && (
          <p className={styles["summary"]} title={summary}>
            {summary}
          </p>
        )}
      </div>
      {error !== undefined && (
        <p className={styles["error"]} role="alert">
          {error}
        </p>
      )}
      {children}
    </section>
  );
}
