import { CheckCircleIcon } from "@solar-icons/react/linear/check-circle";
import { ChecklistMinimalisticIcon } from "@solar-icons/react/linear/checklist-minimalistic";
import { ClockCircleIcon } from "@solar-icons/react/linear/clock-circle";
import { useId, type ReactElement, type ReactNode } from "react";
import { Icon, type IconGlyph } from "../Icon/Icon";
import { useTheme } from "../theme/ThemeProvider";
import styles from "./GroupedList.module.css";
import { useElementWidth } from "./use-element-width";

export const LIST_GROUP_TONES = ["todo", "watch", "done"] as const;

export type ListGroupTone = (typeof LIST_GROUP_TONES)[number];

const GROUP_GLYPHS: Readonly<Record<ListGroupTone, IconGlyph>> = {
  todo: ChecklistMinimalisticIcon,
  watch: ClockCircleIcon,
  done: CheckCircleIcon,
};

export interface GroupedListProps {
  children: ReactNode;
}

export type ListColumns = "aligned" | "folded";

export function listColumnsAt(width: number, alignedFrom: number): ListColumns {
  return width >= alignedFrom ? "aligned" : "folded";
}

export function GroupedList({ children }: GroupedListProps): ReactElement {
  const [sheet, width] = useElementWidth();
  const { groupedListAligned } = useTheme().scale.sizesPx;
  return (
    <div
      ref={sheet}
      className={styles["sheet"]}
      data-columns={listColumnsAt(width, groupedListAligned)}
    >
      {children}
    </div>
  );
}

export interface ListGroupProps {
  tone: ListGroupTone;
  title: string;
  count: number;
  children: ReactNode;
}

export function ListGroup({
  tone,
  title,
  count,
  children,
}: ListGroupProps): ReactElement {
  const titleId = useId();
  return (
    <section className={styles["group"]} aria-labelledby={titleId}>
      <h3 className={styles["head"]} data-tone={tone}>
        <span className={styles["headMark"]} aria-hidden="true">
          <Icon glyph={GROUP_GLYPHS[tone]} />
        </span>
        <span id={titleId}>{title}</span>
        <span className={styles["count"]}>{count}</span>
      </h3>
      <ul className={styles["lines"]} aria-labelledby={titleId}>
        {children}
      </ul>
    </section>
  );
}

export interface WatchMarkProps {
  label?: string;
}

export function WatchMark({ label }: WatchMarkProps): ReactElement {
  const named =
    label === undefined
      ? { "aria-hidden": true }
      : { role: "img", "aria-label": label, title: label };
  return (
    <span className={styles["watchMark"]} {...named}>
      <Icon glyph={ClockCircleIcon} />
    </span>
  );
}

export interface ListLineProps {
  mark: ReactNode;
  name: string;
  area: ReactNode;
  value: string;
  flagged?: boolean;
  progress?: ReactNode;
  chip?: ReactNode;
  context?: string;
  actions?: ReactNode;
  quiet?: boolean;
}

export function ListLine({
  mark,
  name,
  area,
  value,
  flagged = false,
  progress,
  chip,
  context,
  actions,
  quiet = false,
}: ListLineProps): ReactElement {
  const hasTrail = context !== undefined || actions !== undefined;
  return (
    <li className={styles["line"]} aria-label={name} data-quiet={quiet}>
      <div className={styles["lead"]}>
        <span className={styles["mark"]}>{mark}</span>
        <span className={styles["name"]}>{name}</span>
        <span className={styles["area"]}>{area}</span>
        <span className={styles["value"]} data-flagged={flagged}>
          <span className={styles["valueText"]}>{value}</span>
          {progress !== undefined && (
            <span className={styles["progress"]}>{progress}</span>
          )}
          {chip}
        </span>
      </div>
      <div className={styles["trail"]} data-trail={hasTrail ? "shown" : "none"}>
        <span className={styles["context"]} title={context}>
          {context}
        </span>
        <div className={styles["actions"]}>{actions}</div>
      </div>
    </li>
  );
}

export interface ListNoteProps {
  children: string;
}

export function ListNote({ children }: ListNoteProps): ReactElement {
  return <p className={styles["note"]}>{children}</p>;
}
