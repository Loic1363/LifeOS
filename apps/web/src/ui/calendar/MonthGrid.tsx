import type { ReactElement } from "react";
import { AreaMarker } from "../AreaMarker/AreaMarker";
import { useTheme } from "../theme/ThemeProvider";
import styles from "./calendar.module.css";
import type { CalendarDay, DayEntry, MonthWeek } from "./calendar-types";
import { linesThatFit, shownLines } from "./day-capacity";
import { DayEntryLine, PeriodChip } from "./DayEntryLine";
import { useElementHeight } from "./use-element-height";

export interface MonthGridProps {
  weekdays: readonly string[];
  weeks: readonly MonthWeek[];
  periodsHeading: string;
  compact?: boolean;
}

export const COMPACT_MARKS = 4;

export function countLabel(day: CalendarDay): string {
  const count = day.entries.length;
  return `${day.label}, ${String(count)} ${count === 1 ? "item" : "items"}`;
}

function DayHead({ day }: { day: CalendarDay }): ReactElement {
  return (
    <span className={styles["dayHead"]}>
      <span className={styles["weight"]}>{day.weight ?? ""}</span>
      <span className={styles["dayNumber"]}>{day.dayNumber}</span>
    </span>
  );
}

function Cell({
  day,
  capacity,
}: {
  day: CalendarDay;
  capacity: number;
}): ReactElement {
  const { shown, more } = shownLines(day.entries.length, capacity);
  return (
    <div
      className={styles["cell"]}
      data-outside={day.outside}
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
      <DayHead day={day} />
      <ul className={styles["entries"]}>
        {day.entries.slice(0, shown).map((entry) => (
          <DayEntryLine key={entry.key} entry={entry} />
        ))}
        {more > 0 && (
          <li className={styles["more"]} data-testid="more">
            +{more}
          </li>
        )}
      </ul>
    </div>
  );
}

function CompactMark({ entry }: { entry: DayEntry }): ReactElement {
  return entry.state === undefined ? (
    <AreaMarker area={entry.tone} />
  ) : (
    <span
      className={`${styles["dot"] ?? ""} ${styles["toned"] ?? ""}`}
      data-tone={entry.tone}
      data-state={entry.state}
    />
  );
}

function CompactCell({ day }: { day: CalendarDay }): ReactElement {
  const extra = day.entries.length - COMPACT_MARKS;
  return (
    <button
      type="button"
      className={styles["cell"]}
      data-compact="true"
      data-outside={day.outside}
      data-today={day.today}
      data-holiday={day.holiday}
      aria-label={countLabel(day)}
      aria-pressed={day.selected}
      aria-current={day.today ? "date" : undefined}
      onClick={day.onOpen}
    >
      <span className={styles["dayNumber"]}>{day.dayNumber}</span>
      <span className={styles["marks"]} aria-hidden="true">
        {day.entries.slice(0, COMPACT_MARKS).map((entry) => (
          <CompactMark key={entry.key} entry={entry} />
        ))}
      </span>
      {extra > 0 && <span className={styles["extra"]}>+{extra}</span>}
    </button>
  );
}

function Rail({
  week,
  capacity,
  heading,
}: {
  week: MonthWeek;
  capacity: number;
  heading: string;
}): ReactElement {
  const { shown, more } = shownLines(week.periods.length, capacity + 1);
  return (
    <div className={styles["rail"]}>
      <ul
        className={styles["railList"]}
        aria-label={`${heading}, ${week.label}`}
      >
        {week.periods.slice(0, shown).map((period) => (
          <PeriodChip key={period.key} period={period} />
        ))}
        {more > 0 && <li className={styles["more"]}>+{more}</li>}
      </ul>
    </div>
  );
}

export function MonthGrid({
  weekdays,
  weeks,
  periodsHeading,
  compact = false,
}: MonthGridProps): ReactElement {
  const [grid, height] = useElementHeight();
  const { scale } = useTheme();
  const capacity = linesThatFit(
    weeks.length === 0 ? 0 : height / weeks.length,
    scale,
  );
  const railed = !compact && weeks.some((week) => week.periods.length > 0);
  return (
    <div
      className={styles["month"]}
      data-compact={compact}
      data-railed={railed}
    >
      <div className={styles["weekdays"]}>
        {railed && <div className={styles["railHead"]}>{periodsHeading}</div>}
        {weekdays.map((weekday) => (
          <div key={weekday} className={styles["weekday"]}>
            {weekday}
          </div>
        ))}
      </div>
      <div ref={grid} className={styles["weeks"]} data-testid="month-weeks">
        {weeks.map((week) => (
          <div key={week.key} className={styles["week"]}>
            {railed && (
              <Rail week={week} capacity={capacity} heading={periodsHeading} />
            )}
            {week.days.map((day) =>
              compact ? (
                <CompactCell key={day.key} day={day} />
              ) : (
                <Cell key={day.key} day={day} capacity={capacity} />
              ),
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
