import type { ReactElement } from "react";
import styles from "./calendar.module.css";
import type { CalendarDay, PeriodEntry } from "./calendar-types";
import { DayEntryLine, PeriodChip } from "./DayEntryLine";
import { countLabel } from "./MonthGrid";

export interface WeekListProps {
  days: readonly CalendarDay[];
  periods: readonly PeriodEntry[];
  periodsHeading: string;
  emptyDay: string;
  compact?: boolean;
}

function DayColumn({
  day,
  emptyDay,
}: {
  day: CalendarDay;
  emptyDay: string;
}): ReactElement {
  return (
    <div
      className={styles["column"]}
      data-today={day.today}
      data-holiday={day.holiday}
    >
      <button
        type="button"
        className={styles["cellTarget"]}
        aria-label={countLabel(day)}
        aria-current={day.today ? "date" : undefined}
        onClick={day.onOpen}
      />
      <div className={styles["columnHead"]}>
        <span className={styles["columnDay"]}>{day.heading}</span>
        <span className={styles["weight"]}>{day.weight ?? ""}</span>
      </div>
      {day.entries.length === 0 ? (
        <p className={styles["emptyDay"]}>{emptyDay}</p>
      ) : (
        <ul className={styles["entries"]}>
          {day.entries.map((entry) => (
            <DayEntryLine key={entry.key} entry={entry} density="roomy" />
          ))}
        </ul>
      )}
    </div>
  );
}

export function WeekList({
  days,
  periods,
  periodsHeading,
  emptyDay,
  compact = false,
}: WeekListProps): ReactElement {
  return (
    <div className={styles["weekView"]} data-compact={compact}>
      {periods.length > 0 && (
        <section className={styles["strip"]} aria-label={periodsHeading}>
          <h2 className={styles["stripHead"]}>{periodsHeading}</h2>
          <ul className={styles["stripList"]}>
            {periods.map((period) => (
              <PeriodChip key={period.key} period={period} />
            ))}
          </ul>
        </section>
      )}
      <div className={styles["columns"]} data-testid="week-columns">
        {days.map((day) => (
          <DayColumn key={day.key} day={day} emptyDay={emptyDay} />
        ))}
      </div>
    </div>
  );
}
