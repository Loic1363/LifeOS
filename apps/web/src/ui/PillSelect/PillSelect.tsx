import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import type { ReactElement, ReactNode } from "react";
import { Icon } from "../Icon/Icon";
import styles from "./PillSelect.module.css";
import { useWording } from "../wording/WordingProvider";

export interface PillSelectProps {
  icon?: ReactNode;
  value: string;
  label: string;
  onClick: () => void;
}

export function PillSelect({
  icon,
  value,
  label,
  onClick,
}: PillSelectProps): ReactElement {
  const { labelled } = useWording().messages.common;
  return (
    <button
      type="button"
      className={styles["pill"]}
      aria-label={labelled(label, value)}
      onClick={onClick}
    >
      {icon !== undefined && <span className={styles["lead"]}>{icon}</span>}
      <span className={styles["value"]}>{value}</span>
      <span className={styles["chevron"]}>
        <Icon glyph={AltArrowDownIcon} size="sm" />
      </span>
    </button>
  );
}

export interface PillGroupProps {
  label: string;
  children: ReactNode;
}

export function PillGroup({ label, children }: PillGroupProps): ReactElement {
  return (
    <div className={styles["group"]} role="group" aria-label={label}>
      {children}
    </div>
  );
}

export interface PillButtonProps {
  label: string;
  icon?: ReactNode;
  text?: string;
  disabled?: boolean;
  onClick: () => void;
}

export function PillButton({
  label,
  icon,
  text,
  disabled = false,
  onClick,
}: PillButtonProps): ReactElement {
  return (
    <button
      type="button"
      className={`${styles["pill"] ?? ""} ${styles["plain"] ?? ""}`}
      aria-label={label}
      title={text === undefined ? label : undefined}
      disabled={disabled}
      onClick={onClick}
    >
      {icon !== undefined && <span className={styles["lead"]}>{icon}</span>}
      {text !== undefined && <span className={styles["value"]}>{text}</span>}
    </button>
  );
}

export interface PillLabelProps {
  text: string;
}

export function PillLabel({ text }: PillLabelProps): ReactElement {
  return (
    <span
      className={`${styles["pill"] ?? ""} ${styles["static"] ?? ""}`}
      aria-live="polite"
    >
      <span className={styles["value"]}>{text}</span>
    </span>
  );
}
