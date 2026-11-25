import { CheckCircleIcon } from "@solar-icons/react/linear/check-circle";
import { CloseCircleIcon } from "@solar-icons/react/linear/close-circle";
import { MinusCircleIcon } from "@solar-icons/react/linear/minus-circle";
import { RefreshIcon } from "@solar-icons/react/linear/refresh";
import type { ReactElement } from "react";
import { Icon, type IconGlyph } from "../Icon/Icon";
import styles from "./StepList.module.css";

export type StepItemState =
  "waiting" | "running" | "done" | "failed" | "skipped";

export interface StepItem {
  readonly key: string;
  readonly label: string;
  readonly state: StepItemState;
  readonly detail?: string;
}

export interface StepListProps {
  label: string;
  steps: readonly StepItem[];
}

const STATE_ICONS: Readonly<Partial<Record<StepItemState, IconGlyph>>> = {
  running: RefreshIcon,
  done: CheckCircleIcon,
  failed: CloseCircleIcon,
  skipped: MinusCircleIcon,
};

const STATE_WORDS: Readonly<Record<StepItemState, string>> = {
  waiting: "to do",
  running: "in progress",
  done: "done",
  failed: "failed",
  skipped: "not needed",
};

export function StepList({ label, steps }: StepListProps): ReactElement {
  return (
    <ol className={styles["steps"]} aria-label={label}>
      {steps.map((step) => {
        const glyph = STATE_ICONS[step.state];
        return (
          <li
            key={step.key}
            className={styles["step"]}
            data-state={step.state}
            aria-current={step.state === "running" ? "step" : undefined}
          >
            <span className={styles["mark"]} aria-hidden="true">
              {glyph === undefined ? (
                <span className={styles["dot"]} />
              ) : (
                <Icon glyph={glyph} />
              )}
            </span>
            <span className={styles["text"]}>
              <span className={styles["label"]}>
                {step.label}
                <span className={styles["state"]}>
                  , {STATE_WORDS[step.state]}
                </span>
              </span>
              {step.detail !== undefined && (
                <span className={styles["detail"]}>{step.detail}</span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
