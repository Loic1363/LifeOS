import { DangerCircleIcon } from "@solar-icons/react/linear/danger-circle";
import type { ReactElement } from "react";
import { Icon } from "../Icon/Icon";
import styles from "./AlertBanner.module.css";

export interface AlertAction {
  label: string;
  onClick: () => void;
}

export interface AlertBannerProps {
  message: string;
  action?: AlertAction;
}

export function AlertBanner({
  message,
  action,
}: AlertBannerProps): ReactElement {
  return (
    <div className={styles["banner"]} role="alert">
      <span className={styles["icon"]}>
        <Icon glyph={DangerCircleIcon} />
      </span>
      <span className={styles["message"]}>{message}</span>
      {action !== undefined && (
        <button
          type="button"
          className={styles["action"]}
          onClick={action.onClick}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
