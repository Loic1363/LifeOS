import { CheckCircleIcon } from "@solar-icons/react/linear/check-circle";
import { CloseCircleIcon } from "@solar-icons/react/linear/close-circle";
import { FlagIcon } from "@solar-icons/react/linear/flag";
import { RoundArrowRightIcon } from "@solar-icons/react/linear/round-arrow-right";
import type { ReactElement } from "react";
import { Icon, type IconGlyph } from "../Icon/Icon";
import styles from "./StateMark.module.css";

export const MARKED_STATES = [
  "planned",
  "done",
  "declined",
  "postponed",
  "missed",
] as const;

export type MarkedState = (typeof MARKED_STATES)[number];

export type StateMarkSize = "sm" | "md";

export interface StateMarkProps {
  state: MarkedState;
  size?: StateMarkSize;
  label?: string;
}

const GLYPHS: Readonly<Record<Exclude<MarkedState, "planned">, IconGlyph>> = {
  done: CheckCircleIcon,
  declined: CloseCircleIcon,
  postponed: RoundArrowRightIcon,
  missed: FlagIcon,
};

export function StateMark({
  state,
  size = "md",
  label,
}: StateMarkProps): ReactElement {
  const named =
    label === undefined
      ? { "aria-hidden": true }
      : { role: "img", "aria-label": label, title: label };
  return (
    <span
      className={styles["mark"]}
      data-state={state}
      data-size={size}
      {...named}
    >
      {state === "planned" ? (
        <span className={styles["ring"]} />
      ) : (
        <Icon glyph={GLYPHS[state]} size={size === "sm" ? "sm" : "md"} />
      )}
    </span>
  );
}

export interface StateMarksItem {
  readonly key: string;
  readonly state: MarkedState;
  readonly label: string;
}

export interface StateMarksProps {
  label: string;
  items: readonly StateMarksItem[];
}

export function StateMarks({ label, items }: StateMarksProps): ReactElement {
  return (
    <ol className={styles["marks"]} aria-label={label}>
      {items.map((item) => (
        <li key={item.key} className={styles["marksItem"]}>
          <StateMark state={item.state} size="sm" label={item.label} />
        </li>
      ))}
    </ol>
  );
}
