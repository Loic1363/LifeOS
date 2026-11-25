import { CheckCircleIcon } from "@solar-icons/react/linear/check-circle";
import { CloseCircleIcon } from "@solar-icons/react/linear/close-circle";
import { DangerTriangleIcon } from "@solar-icons/react/linear/danger-triangle";
import { QuestionCircleIcon } from "@solar-icons/react/linear/question-circle";
import type { ReactElement, ReactNode } from "react";
import { Icon, type IconGlyph } from "../Icon/Icon";
import styles from "./StatusList.module.css";

export type StatusState = "ok" | "warning" | "problem" | "unknown";

export interface StatusItem {
  readonly key: string;
  readonly state: StatusState;
  readonly title: string;
  readonly detail: string;
  readonly action?: string;
  readonly extra?: ReactNode;
}

export interface StatusListProps {
  label: string;
  items: readonly StatusItem[];
}

export interface StatusMarkProps {
  state: StatusState;
  label: string;
}

const STATE_ICONS: Readonly<Record<StatusState, IconGlyph>> = {
  ok: CheckCircleIcon,
  warning: DangerTriangleIcon,
  problem: CloseCircleIcon,
  unknown: QuestionCircleIcon,
};

export function StatusMark({ state, label }: StatusMarkProps): ReactElement {
  return (
    <span className={styles["mark"]} data-state={state}>
      <Icon glyph={STATE_ICONS[state]} />
      <span>{label}</span>
    </span>
  );
}

const STATE_LABELS: Readonly<Record<StatusState, string>> = {
  ok: "Fine",
  warning: "To watch",
  problem: "Problem",
  unknown: "Not known",
};

export function StatusList({ label, items }: StatusListProps): ReactElement {
  return (
    <ul className={styles["list"]} aria-label={label}>
      {items.map((item) => (
        <li key={item.key} className={styles["item"]} data-state={item.state}>
          <StatusMark state={item.state} label={STATE_LABELS[item.state]} />
          <div className={styles["text"]}>
            <span className={styles["title"]}>{item.title}</span>
            <span className={styles["detail"]}>{item.detail}</span>
            {item.action !== undefined && (
              <span className={styles["action"]}>{item.action}</span>
            )}
            {item.extra !== undefined && (
              <div className={styles["extra"]}>{item.extra}</div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
