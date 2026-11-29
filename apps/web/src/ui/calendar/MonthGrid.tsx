import type { CSSProperties, ReactElement } from "react";
import { AreaMarker } from "../AreaMarker/AreaMarker";
import { StateMark } from "../StateMark/StateMark";
import styles from "./calendar.module.css";
import { ItemMark } from "./ItemMark";
import type { MonthCell, MonthWeek } from "./calendar-types";
import { useTheme } from "../theme/ThemeProvider";
import { monthCapacity } from "./month-capacity";
import {
  dayTones,
  monthWeekLayout,
  type BarSegment,
  type DayLayout,
  type PlacedLine,
} from "./month-week-layout";
import { useElementHeight } from "./use-element-height";

export interface MonthGridProps {
  weekdays: readonly string[];
  weeks: readonly MonthWeek[];
  compact?: boolean;
}

const COMPACT_MARKERS = 3;

function variables(values: Record<string, number>): CSSProperties {
  return values;
}

function Line({ placed }: { placed: PlacedLine }): ReactElement {
  const { line, slot } = placed;
  return (
    <li
      className={styles["monthSlot"]}
      style={variables({ "--month-slot": slot + 1 })}
    >
      <button
        type="button"
        className={`${styles["monthLine"] ?? ""} ${styles["toned"] ?? ""}`}
        data-tone={line.tone}
        data-mark={line.mark}
        aria-label={line.label}
        onClick={(event) => {
          line.onOpen(event.currentTarget);
        }}
      >
        <AreaMarker area={line.tone} />
        {line.time !== "" && (
          <span className={styles["monthLineTime"]}>{line.time}</span>
        )}
        <ItemMark mark={line.mark} label={line.markLabel} />
        <span
          className={`${styles["monthLineTitle"] ?? ""} ${styles["itemTitle"] ?? ""}`}
        >
          {line.title}
        </span>
        {line.marks !== undefined && (
          <span className={styles["lineMarks"]} aria-hidden="true">
            {line.marks.map((mark) => (
              <StateMark key={mark.key} state={mark.state} size="sm" />
            ))}
          </span>
        )}
      </button>
    </li>
  );
}

function Bar({ segment }: { segment: BarSegment }): ReactElement {
  const { bar } = segment;
  return (
    <li
      className={styles["monthBarSlot"]}
      style={variables({
        "--bar-column": segment.column + 1,
        "--bar-span": segment.span,
        "--bar-lane": bar.lane + 1,
      })}
    >
      <button
        type="button"
        className={`${styles["monthBar"] ?? ""} ${styles["toned"] ?? ""}`}
        data-tone={bar.tone}
        data-mark={bar.mark}
        data-continues-before={segment.continuesBefore}
        data-continues-after={segment.continuesAfter}
        aria-label={bar.label}
        onClick={(event) => {
          bar.onOpen(event.currentTarget);
        }}
      >
        <ItemMark mark={bar.mark} label={bar.markLabel} />
        <span className={styles["itemTitle"]}>{bar.title}</span>
      </button>
    </li>
  );
}

function CompactCell({
  cell,
  tones,
}: {
  cell: MonthCell;
  tones: ReturnType<typeof dayTones>;
}): ReactElement {
  const extra = tones.length - COMPACT_MARKERS;
  return (
    <button
      type="button"
      className={styles["monthCell"]}
      data-outside={cell.outside}
      data-today={cell.today}
      data-holiday={cell.holiday === true}
      data-compact="true"
      aria-label={`${cell.label}, ${String(tones.length)} ${tones.length === 1 ? "event" : "events"}`}
      onClick={cell.onOpenDay}
    >
      <span className={styles["monthDay"]}>{cell.dayNumber}</span>
      <span className={styles["monthMarkers"]}>
        {tones.slice(0, COMPACT_MARKERS).map((tone, index) => (
          <AreaMarker key={`${tone}-${String(index)}`} area={tone} />
        ))}
        {extra > 0 && <span className={styles["monthExtra"]}>+{extra}</span>}
      </span>
    </button>
  );
}

function Cell({
  cell,
  day,
}: {
  cell: MonthCell;
  day: DayLayout;
}): ReactElement {
  return (
    <div
      className={styles["monthCell"]}
      data-outside={cell.outside}
      data-today={cell.today}
      data-holiday={cell.holiday === true}
    >
      <button
        type="button"
        tabIndex={-1}
        className={styles["monthTarget"]}
        aria-label={`New event on ${cell.label}`}
        onClick={cell.onCreate}
      />
      <button
        type="button"
        className={styles["monthDay"]}
        aria-label={`Open ${cell.label}`}
        aria-current={cell.today ? "date" : undefined}
        onClick={cell.onOpenDay}
      >
        {cell.dayNumber}
      </button>
      <ul className={styles["monthLines"]}>
        {day.lines.map((placed) => (
          <Line key={placed.line.key} placed={placed} />
        ))}
        {day.more > 0 && (
          <li
            className={styles["monthSlot"]}
            style={variables({ "--month-slot": day.moreSlot + 1 })}
          >
            <button
              type="button"
              className={styles["monthMore"]}
              aria-label={`${String(day.more)} more on ${cell.label}`}
              onClick={cell.onOpenDay}
            >
              + {day.more} more
            </button>
          </li>
        )}
      </ul>
    </div>
  );
}

function Week({
  week,
  capacity,
}: {
  week: MonthWeek;
  capacity: number;
}): ReactElement {
  const layout = monthWeekLayout(week, capacity);
  return (
    <div className={styles["week"]}>
      {week.cells.map((cell, column) => {
        const day = layout.days[column];
        return (
          day !== undefined && <Cell key={cell.key} cell={cell} day={day} />
        );
      })}
      {layout.segments.length > 0 && (
        <ul className={styles["monthBars"]} data-testid="month-bars">
          {layout.segments.map((segment) => (
            <Bar
              key={`${segment.bar.key}@${String(segment.column)}`}
              segment={segment}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

export function MonthGrid({
  weekdays,
  weeks,
  compact = false,
}: MonthGridProps): ReactElement {
  const [grid, height] = useElementHeight();
  const { scale } = useTheme();
  const capacity = monthCapacity(
    weeks.length === 0 ? 0 : height / weeks.length,
    scale,
  );
  return (
    <div className={styles["month"]} data-compact={compact}>
      <div className={styles["weekdays"]}>
        {weekdays.map((weekday) => (
          <div key={weekday} className={styles["weekday"]}>
            {weekday}
          </div>
        ))}
      </div>
      <div ref={grid} className={styles["weeks"]} data-testid="month-weeks">
        {weeks.map((week) =>
          compact ? (
            <div key={week.key} className={styles["week"]}>
              {week.cells.map((cell, column) => (
                <CompactCell
                  key={cell.key}
                  cell={cell}
                  tones={dayTones(week, column)}
                />
              ))}
            </div>
          ) : (
            <Week key={week.key} week={week} capacity={capacity} />
          ),
        )}
      </div>
    </div>
  );
}
