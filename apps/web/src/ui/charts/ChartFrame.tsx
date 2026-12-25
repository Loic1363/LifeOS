import { useId, type ReactElement, type ReactNode } from "react";
import styles from "./charts.module.css";

export type ChartInsightTone = "good" | "bad" | "neutral";

export interface ChartInsightPart {
  readonly text: string;
  readonly figure: boolean;
}

export interface ChartInsight {
  readonly parts: readonly ChartInsightPart[];
  readonly tone: ChartInsightTone;
}

export interface ChartFrameProps {
  title: string;
  summary: string;
  insight?: ChartInsight | undefined;
  aside?: ReactNode;
  note?: string | undefined;
  children: (summaryId: string) => ReactNode;
}

function insightText(insight: ChartInsight): string {
  return insight.parts.map((part) => part.text).join("");
}

function ChartInsightLine({
  insight,
}: {
  insight: ChartInsight;
}): ReactElement {
  return (
    <p
      className={styles["insight"]}
      data-part="insight"
      data-tone={insight.tone}
      title={insightText(insight)}
    >
      {insight.parts.map((part, index) =>
        part.figure ? (
          <span
            key={index}
            className={styles["insightFigure"]}
            data-part="insight-figure"
          >
            {part.text}
          </span>
        ) : (
          part.text
        ),
      )}
    </p>
  );
}

export function ChartFrame({
  title,
  summary,
  insight,
  aside,
  note,
  children,
}: ChartFrameProps): ReactElement {
  const titleId = useId();
  const summaryId = useId();
  return (
    <figure className={styles["frame"]} aria-labelledby={titleId}>
      <figcaption
        className={styles["caption"]}
        data-insight={insight !== undefined}
      >
        <h3 id={titleId} className={styles["title"]}>
          {title}
        </h3>
        {insight !== undefined && <ChartInsightLine insight={insight} />}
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
  detail?: string | undefined;
  note?: string;
  fitsText?: boolean;
  wraps?: boolean;
  align?: "start" | "center" | "end";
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

function roomAt(x: number, plotWidth: number): number {
  switch (alignmentAt(x, plotWidth)) {
    case "start":
      return plotWidth - x;
    case "end":
      return x;
    case "center":
      return 2 * Math.min(x, plotWidth - x);
  }
}

export function ChartTooltip({
  lead,
  value,
  detail,
  note,
  fitsText = false,
  wraps = false,
  align,
  x,
  y,
  plotWidth,
}: ChartTooltipProps): ReactElement {
  return (
    <div
      className={styles["tooltip"]}
      data-align={align ?? alignmentAt(x, plotWidth)}
      data-fits-text={fitsText || undefined}
      data-wraps={wraps || undefined}
      style={
        wraps
          ? { left: x, top: y, maxWidth: roomAt(x, plotWidth) }
          : { left: x, top: y }
      }
      aria-hidden="true"
    >
      <span className={styles["tooltipLead"]}>{lead}</span>
      <span className={styles["tooltipValue"]}>{value}</span>
      {detail !== undefined && (
        <span className={styles["tooltipLead"]}>{detail}</span>
      )}
      {note !== undefined && (
        <span className={styles["tooltipNote"]}>{note}</span>
      )}
    </div>
  );
}
