import type { ReactElement, ReactNode } from "react";
import styles from "./IconButton.module.css";

export interface IconButtonProps {
  icon: ReactNode;
  label: string;
  describedBy?: string;
  disabled?: boolean;
  onClick?: () => void;
}

export function IconButton({
  icon,
  label,
  describedBy,
  disabled = false,
  onClick,
}: IconButtonProps): ReactElement {
  return (
    <button
      type="button"
      className={styles["button"]}
      aria-label={label}
      title={label}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={onClick}
    >
      {icon}
    </button>
  );
}
