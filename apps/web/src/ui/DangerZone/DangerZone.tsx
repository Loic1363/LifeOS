import { useId, type ReactElement, type ReactNode } from "react";
import styles from "./DangerZone.module.css";

export interface DangerZoneProps {
  label?: string;
  title: string;
  description: string;
  children: ReactNode;
}

export const DANGER_ZONE_LABEL = "Danger zone";

export function DangerZone({
  label = DANGER_ZONE_LABEL,
  title,
  description,
  children,
}: DangerZoneProps): ReactElement {
  const titleId = useId();
  return (
    <div className={styles["zone"]}>
      <p className={styles["divider"]}>
        <span className={styles["dividerLabel"]}>{label}</span>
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
