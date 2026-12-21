import { useId, type ReactElement, type ReactNode } from "react";
import type { ChartInsight } from "../charts/ChartFrame";
import styles from "./StudioFigure.module.css";

export type FigureLevel = "section" | "part";

export interface StudioFigureProps {
  title: string;
  summary: string;
  note?: string | undefined;
  lines?: readonly string[] | undefined;
  insight?: ChartInsight | undefined;
  aside?: ReactNode;
  level?: FigureLevel;
  children: (summaryId: string) => ReactNode;
}

function InsightLine({ insight }: { insight: ChartInsight }): ReactElement {
  return (
    <p
      className={styles["insight"]}
      data-part="insight"
      data-tone={insight.tone}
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

export function StudioFigure({
  title,
  summary,
  note,
  lines = [],
  insight,
  aside,
  level = "section",
  children,
}: StudioFigureProps): ReactElement {
  const titleId = useId();
  const summaryId = useId();
  const Title = level === "section" ? "h2" : "h3";
  return (
    <figure
      className={styles["figure"]}
      aria-labelledby={titleId}
      data-level={level}
    >
      <figcaption className={styles["caption"]}>
        <Title id={titleId} className={styles["title"]}>
          {title}
        </Title>
        {note !== undefined && <p className={styles["note"]}>{note}</p>}
        {aside}
        {lines.map((line) => (
          <p key={line} className={styles["line"]} data-part="chart-line">
            {line}
          </p>
        ))}
        {insight !== undefined && <InsightLine insight={insight} />}
      </figcaption>
      <p id={summaryId} className={styles["summary"]}>
        {summary}
      </p>
      {children(summaryId)}
    </figure>
  );
}
