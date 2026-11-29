import type { ReactElement } from "react";
import { StateMark } from "../StateMark/StateMark";
import styles from "./calendar.module.css";
import type { CalendarMark } from "./calendar-types";

export interface ItemMarkProps {
  mark: CalendarMark | undefined;
  label: string | undefined;
}

export function ItemMark({ mark, label }: ItemMarkProps): ReactElement | null {
  if (mark === undefined) {
    return null;
  }
  return (
    <span className={styles["itemMark"]}>
      <StateMark
        state={mark}
        size="sm"
        {...(label === undefined ? {} : { label })}
      />
    </span>
  );
}
