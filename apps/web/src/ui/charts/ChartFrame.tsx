import { useId, type ReactElement, type ReactNode } from "react";
import styles from "./charts.module.css";

export interface ChartFrameProps {
  title: string;
  summary: string;
  aside?: ReactNode;
  note?: string | undefined;
  children: (summaryId: string) => ReactNode;
}

export function ChartFrame({
  title,
  summary,
  aside,
  note,
  children,
}: ChartFrameProps): ReactElement {
  const titleId = useId();
  const summaryId = useId();
  return (
    <figure className={styles["frame"]} aria-labelledby={titleId}>
      <figcaption className={styles["caption"]}>
        <h3 id={titleId} className={styles["title"]}>
          {title}
        </h3>
        {aside}
      </figcaption>
      <p id={summaryId} className={styles["summary"]}>
        {summary}
      </p>
      {children(summaryId)}
      {note !== undefined && <p className={styles["frameNote"]}>{note}</p>}
    </figure>
  );
}

export interface ChartTooltipProps {
  lead: string;
  value: string;
  note?: string;
  x: number;
  y: number;
  plotWidth: number;
}

function alignmentAt(x: number, plotWidth: number): "start" | "center" | "end" {
  if (x < plotWidth / 3) {
    return "start";
  }
  return x > (plotWidth * 2) / 3 ? "end" : "center";
}

export function ChartTooltip({
  lead,
  value,
  note,
  x,
  y,
  plotWidth,
}: ChartTooltipProps): ReactElement {
  return (
    <div
      className={styles["tooltip"]}
      data-align={alignmentAt(x, plotWidth)}
      style={{ left: x, top: y }}
      aria-hidden="true"
    >
      <span className={styles["tooltipLead"]}>{lead}</span>
      <span className={styles["tooltipValue"]}>{value}</span>
      {note !== undefined && (
        <span className={styles["tooltipNote"]}>{note}</span>
      )}
    </div>
  );
}
