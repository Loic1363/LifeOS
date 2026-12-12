import type { ReactElement } from "react";
import { AreaMarker } from "../AreaMarker/AreaMarker";
import { StateMark } from "../StateMark/StateMark";
import styles from "./calendar.module.css";
import type { DayEntry, PeriodEntry } from "./calendar-types";

export type EntryDensity = "tight" | "roomy";

export interface DayEntryLineProps {
  entry: DayEntry;
  density?: EntryDensity;
}

export function DayEntryLine({
  entry,
  density = "tight",
}: DayEntryLineProps): ReactElement {
  return (
    <li
      className={styles["entry"]}
      data-density={density}
      data-state={entry.state}
      aria-label={entry.label}
    >
      <AreaMarker area={entry.tone} />
      {entry.state !== undefined && <StateMark state={entry.state} size="sm" />}
      {entry.time !== "" && (
        <span className={styles["entryTime"]}>{entry.time}</span>
      )}
      <span className={styles["entryTitle"]}>{entry.title}</span>
    </li>
  );
}

export interface PeriodChipProps {
  period: PeriodEntry;
}

export function PeriodChip({ period }: PeriodChipProps): ReactElement {
  return (
    <li className={styles["periodSlot"]}>
      <button
        type="button"
        className={`${styles["period"] ?? ""} ${styles["toned"] ?? ""}`}
        data-tone={period.tone}
        data-standing={period.standing}
        aria-label={period.label}
        onClick={period.onOpen}
      >
        <AreaMarker area={period.tone} />
        <span className={styles["entryTitle"]}>{period.title}</span>
        <span className={styles["periodProgress"]}>{period.progress}</span>
      </button>
    </li>
  );
}
