import type { ReactElement, ReactNode } from "react";
import styles from "./Button.module.css";

export type ButtonVariant = "primary" | "secondary" | "danger";

export interface ButtonProps {
  variant?: ButtonVariant;
  icon?: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
  children: ReactNode;
}

export function Button({
  variant = "secondary",
  icon,
  disabled = false,
  onClick,
  children,
}: ButtonProps): ReactElement {
  return (
    <button
      type="button"
      className={styles["button"]}
      data-variant={variant}
      disabled={disabled}
      onClick={onClick}
    >
      {icon}
      {children}
    </button>
  );
}
