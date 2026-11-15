import { AltArrowDownIcon } from "@solar-icons/react/linear/alt-arrow-down";
import type { ReactElement } from "react";
import { Icon } from "../Icon/Icon";
import styles from "./UserChip.module.css";

export interface UserChipProps {
  name: string;
  onClick?: () => void;
}

export function UserChip({ name, onClick }: UserChipProps): ReactElement {
  const initial = name.trim().charAt(0).toUpperCase();
  return (
    <button
      type="button"
      className={styles["chip"]}
      aria-label={`Account: ${name}`}
      onClick={onClick}
    >
      <span className={styles["avatar"]} aria-hidden="true">
        {initial}
      </span>
      <span className={styles["name"]}>{name}</span>
      <span className={styles["chevron"]}>
        <Icon glyph={AltArrowDownIcon} size="sm" />
      </span>
    </button>
  );
}
