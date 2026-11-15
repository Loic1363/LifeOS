import { DangerCircleIcon } from "@solar-icons/react/linear/danger-circle";
import { RefreshIcon } from "@solar-icons/react/linear/refresh";
import type { ReactElement } from "react";
import { Icon } from "../Icon/Icon";
import styles from "./SyncControl.module.css";

export type SyncState = "idle" | "running" | "error";

export interface SyncControlProps {
  state: SyncState;
  status: string;
  actionLabel: string;
  compact?: boolean;
  onSync: () => void;
}

export function SyncControl({
  state,
  status,
  actionLabel,
  compact = false,
  onSync,
}: SyncControlProps): ReactElement {
  const running = state === "running";
  const glyph = state === "error" && compact ? DangerCircleIcon : RefreshIcon;
  const indicator = (
    <span className={styles["glyph"]}>
      <Icon glyph={glyph} />
    </span>
  );

  if (compact) {
    const label = `${actionLabel} · ${status}`;
    return (
      <button
        type="button"
        className={styles["compact"]}
        data-state={state}
        aria-label={label}
        title={label}
        disabled={running}
        onClick={onSync}
      >
        {indicator}
      </button>
    );
  }

  return (
    <div className={styles["control"]} data-state={state}>
      <span className={styles["status"]} role="status">
        {state === "error" && (
          <span className={styles["glyph"]}>
            <Icon glyph={DangerCircleIcon} size="sm" />
          </span>
        )}
        {status}
      </span>
      <button
        type="button"
        className={styles["action"]}
        disabled={running}
        onClick={onSync}
      >
        {indicator}
        {actionLabel}
      </button>
    </div>
  );
}
