import type { ReactElement, ReactNode } from "react";
import styles from "./StatusBar.module.css";

export interface StatusBarProps {
  label: string;
  children: ReactNode;
}

export function StatusBar({ label, children }: StatusBarProps): ReactElement {
  return (
    <div className={styles["bar"]} role="group" aria-label={label}>
      {children}
    </div>
  );
}

export interface StatusBarItemProps {
  align?: "start" | "end";
  announced?: boolean;
  children: ReactNode;
}

export function StatusBarItem({
  align = "start",
  announced = false,
  children,
}: StatusBarItemProps): ReactElement {
  return (
    <span
      className={styles["item"]}
      data-align={align}
      aria-live={announced ? "polite" : undefined}
    >
      {children}
    </span>
  );
}
