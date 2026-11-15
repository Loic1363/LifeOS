import type { ReactElement, ReactNode } from "react";
import styles from "./LinkButton.module.css";

export interface LinkButtonProps {
  onClick: () => void;
  label?: string;
  children: ReactNode;
}

export function LinkButton({
  onClick,
  label,
  children,
}: LinkButtonProps): ReactElement {
  return (
    <button
      type="button"
      className={styles["link"]}
      aria-label={label}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
