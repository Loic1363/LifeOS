import type { ReactElement } from "react";
import { AreaMarker, type MarkerArea } from "../AreaMarker/AreaMarker";
import styles from "./Switch.module.css";

export interface SwitchProps {
  label: string;
  checked: boolean;
  marker?: MarkerArea;
  onChange: (checked: boolean) => void;
}

export function Switch({
  label,
  checked,
  marker,
  onChange,
}: SwitchProps): ReactElement {
  return (
    <button
      type="button"
      role="switch"
      className={styles["switch"]}
      aria-checked={checked}
      onClick={() => {
        onChange(!checked);
      }}
    >
      {marker !== undefined && <AreaMarker area={marker} />}
      <span className={styles["label"]}>{label}</span>
      <span className={styles["track"]} aria-hidden="true">
        <span className={styles["thumb"]} />
      </span>
    </button>
  );
}
