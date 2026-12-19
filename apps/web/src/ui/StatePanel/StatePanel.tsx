import { GhostIcon } from "@solar-icons/react/bold-duotone/ghost";
import { useId, type ReactElement, type ReactNode } from "react";
import styles from "./StatePanel.module.css";
import { useWording } from "../wording/WordingProvider";

export interface StatePanelProps {
  title: string;
  message: string;
  actions?: ReactNode;
  details?: string;
}

export function StatePanel({
  title,
  message,
  actions,
  details,
}: StatePanelProps): ReactElement {
  const { technicalDetails } = useWording().messages.frame.errors;
  const titleId = useId();
  return (
    <section className={styles["panel"]} aria-labelledby={titleId}>
      <span className={styles["glyph"]} aria-hidden="true">
        <GhostIcon className={styles["ghost"]} />
      </span>
      <h1 id={titleId} className={styles["title"]}>
        {title}
      </h1>
      <p className={styles["message"]}>{message}</p>
      {actions !== undefined && (
        <div className={styles["actions"]}>{actions}</div>
      )}
      {details !== undefined && (
        <details className={styles["details"]}>
          <summary className={styles["summary"]}>{technicalDetails}</summary>
          <pre className={styles["trace"]}>{details}</pre>
        </details>
      )}
    </section>
  );
}
