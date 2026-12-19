import { useId, type ReactElement, type ReactNode } from "react";
import styles from "./DangerZone.module.css";
import { useWording } from "../wording/WordingProvider";

export interface DangerZoneProps {
  label?: string;
  title: string;
  description: string;
  children: ReactNode;
}

export function DangerZone({
  label,
  title,
  description,
  children,
}: DangerZoneProps): ReactElement {
  const { dangerZone } = useWording().messages.ui;
  const titleId = useId();
  return (
    <div className={styles["zone"]}>
      <p className={styles["divider"]}>
        <span className={styles["dividerLabel"]}>{label ?? dangerZone}</span>
      </p>
      <section className={styles["frame"]} aria-labelledby={titleId}>
        <header className={styles["head"]}>
          <h2 id={titleId} className={styles["title"]}>
            {title}
          </h2>
          <p className={styles["description"]}>{description}</p>
        </header>
        {children}
      </section>
    </div>
  );
}
