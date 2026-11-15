import { CheckCircleIcon } from "@solar-icons/react/linear/check-circle";
import { DangerCircleIcon } from "@solar-icons/react/linear/danger-circle";
import { RefreshIcon } from "@solar-icons/react/linear/refresh";
import type { ReactElement } from "react";
import { Icon, type IconGlyph } from "../Icon/Icon";
import styles from "./StatusNote.module.css";

export type StatusTone = "progress" | "success" | "error";

export interface StatusAction {
  label: string;
  onClick: () => void;
}

export type StatusIndicator = "icon" | "dot";

export interface StatusNoteProps {
  tone: StatusTone;
  text: string;
  indicator?: StatusIndicator;
  action?: StatusAction;
}

const TONE_ICONS: Readonly<Record<StatusTone, IconGlyph>> = {
  progress: RefreshIcon,
  success: CheckCircleIcon,
  error: DangerCircleIcon,
};

export function StatusNote({
  tone,
  text,
  indicator = "icon",
  action,
}: StatusNoteProps): ReactElement {
  return (
    <span
      className={styles["note"]}
      data-tone={tone}
      data-indicator={indicator}
    >
      <span className={styles["text"]} role="status">
        {indicator === "icon" ? (
          <span className={styles["icon"]}>
            <Icon glyph={TONE_ICONS[tone]} />
          </span>
        ) : (
          <span className={styles["dot"]} aria-hidden="true" />
        )}
        {text}
      </span>
      {action !== undefined && (
        <button
          type="button"
          className={styles["action"]}
          onClick={action.onClick}
        >
          {action.label}
        </button>
      )}
    </span>
  );
}
