import type { ReactElement, ReactNode } from "react";
import styles from "./Button.module.css";

export type ButtonVariant = "primary" | "secondary" | "danger";

export interface ButtonProps {
  variant?: ButtonVariant;
  icon?: ReactNode;
  disabled?: boolean;
  label?: string;
  onClick?: () => void;
  children: ReactNode;
}

export function Button({
  variant = "secondary",
  icon,
  disabled = false,
  label,
  onClick,
  children,
}: ButtonProps): ReactElement {
  return (
    <button
      type="button"
      className={styles["button"]}
      data-variant={variant}
      disabled={disabled}
      aria-label={label}
      onClick={onClick}
    >
      {icon}
      {children}
    </button>
  );
}
