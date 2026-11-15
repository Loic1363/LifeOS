import type { ReactElement, ReactNode } from "react";
import styles from "./PageHeader.module.css";

export interface PageHeaderProps {
  icon?: ReactNode;
  title: string;
  actions?: ReactNode;
  children?: ReactNode;
}

export function PageHeader({
  icon,
  title,
  actions,
  children,
}: PageHeaderProps): ReactElement {
  return (
    <div className={styles["header"]} data-testid="page-header">
      <div className={styles["heading"]}>
        {icon !== undefined && <span className={styles["icon"]}>{icon}</span>}
        <h1 className={styles["title"]}>{title}</h1>
      </div>
      {children !== undefined && (
        <div className={styles["aside"]}>{children}</div>
      )}
      {actions !== undefined && (
        <div className={styles["actions"]}>{actions}</div>
      )}
    </div>
  );
}
