import { useId, type ReactElement, type ReactNode } from "react";
import styles from "./settings.module.css";

export interface SettingsSectionProps {
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}

export function SettingsSection({
  title,
  description,
  action,
  children,
}: SettingsSectionProps): ReactElement {
  const titleId = useId();
  return (
    <section className={styles["section"]} aria-labelledby={titleId}>
      <header className={styles["sectionHead"]}>
        <div className={styles["sectionText"]}>
          <h2 id={titleId} className={styles["sectionTitle"]}>
            {title}
          </h2>
          <p className={styles["sectionDescription"]}>{description}</p>
        </div>
        {action !== undefined && (
          <div className={styles["sectionAction"]}>{action}</div>
        )}
      </header>
      {children}
    </section>
  );
}
