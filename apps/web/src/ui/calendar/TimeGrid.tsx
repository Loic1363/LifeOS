import {
  useLayoutEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type MouseEvent,
  type ReactElement,
} from "react";
import { formatHourLabel } from "../../style";
import { AreaMarker } from "../AreaMarker/AreaMarker";
import { useTheme } from "../theme/ThemeProvider";
import styles from "./calendar.module.css";
import { StateMark } from "../StateMark/StateMark";
import { ItemMark } from "./ItemMark";
import type {
  TimeGridBar,
  TimeGridBlock,
  TimeGridDay,
  TimeGridMore,
} from "./calendar-types";

export interface TimeGridProps {
  days: readonly TimeGridDay[];
  bars: readonly TimeGridBar[];
  more?: readonly TimeGridMore[];
  barLanes: number;
  nowLabel?: string;
  compact?: boolean;
  onCreate: (dayKey: string, minute: number | null) => void;
}

const MINUTES_PER_HOUR = 60;
const HALF_HOUR = 30;
const CROWDED_FROM_LANES = 3;
const MIDDLE_OF_HOUR = 0.5;
const LABEL_REACH_hours = 0.25;

function variables(values: Record<string, number>): CSSProperties {
  return values;
}

function minuteClicked(event: MouseEvent<HTMLElement>, hour: number): number {
  const { clientHeight } = event.currentTarget;
  const lowerHalf =
    clientHeight > 0 && event.nativeEvent.offsetY >= clientHeight / 2;
  return hour * MINUTES_PER_HOUR + (lowerHalf ? HALF_HOUR : 0);
}

function coveredByNow(
  hour: number,
  nowLabel: string | undefined,
  nowHours: number | undefined,
): boolean {
  return (
    nowLabel !== undefined &&
    nowHours !== undefined &&
    Math.abs(nowHours - (hour + MIDDLE_OF_HOUR)) < LABEL_REACH_hours
  );
}

function Block({ block }: { block: TimeGridBlock }): ReactElement {
  return (
    <button
      type="button"
      className={`${styles["event"] ?? ""} ${styles["toned"] ?? ""}`}
      data-tone={block.tone}
      data-mark={block.mark}
      data-density={block.density}
      data-crowded={block.lanes >= CROWDED_FROM_LANES}
      aria-label={block.label}
      style={variables({
        "--event-start": block.startHours,
        "--event-length": block.lengthHours,
        "--event-lane": block.lane,
        "--event-lanes": block.lanes,
      })}
      onClick={(event) => {
        block.onOpen(event.currentTarget);
      }}
    >
      <span className={styles["eventMarker"]}>
        <AreaMarker area={block.tone} />
      </span>
      <span className={styles["eventTitle"]}>
        <ItemMark mark={block.mark} label={block.markLabel} />
        <span className={styles["itemTitle"]}>{block.title}</span>
      </span>
      <span className={styles["eventTime"]}>{block.time}</span>
      {block.detail !== undefined && (
        <span className={styles["eventDetail"]}>{block.detail}</span>
      )}
      <span className={styles["eventLink"]}>See details</span>
    </button>
  );
}

function Bar({ bar }: { bar: TimeGridBar }): ReactElement {
  return (
    <button
      type="button"
      className={`${styles["bar"] ?? ""} ${styles["toned"] ?? ""}`}
      data-tone={bar.tone}
      data-mark={bar.mark}
      data-continues-before={bar.continuesBefore}
      data-continues-after={bar.continuesAfter}
      aria-label={bar.label}
      style={variables({
        "--bar-column": bar.column + 1,
        "--bar-span": bar.span,
        "--bar-lane": bar.lane + 1,
      })}
      onClick={(event) => {
        bar.onOpen(event.currentTarget);
      }}
    >
      <ItemMark mark={bar.mark} label={bar.markLabel} />
      <span className={styles["itemTitle"]}>{bar.title}</span>
      {bar.marks !== undefined && (
        <span className={styles["barMarks"]} aria-hidden="true">
          {bar.marks.map((mark) => (
            <StateMark key={mark.key} state={mark.state} size="sm" />
          ))}
        </span>
      )}
    </button>
  );
}

export function TimeGrid({
  days,
  bars,
  more = [],
  barLanes,
  nowLabel,
  compact = false,
  onCreate,
}: TimeGridProps): ReactElement {
  const scroller = useRef<HTMLDivElement>(null);
  const nowHours = days.find((day) => day.nowHours !== undefined)?.nowHours;
  const { calendarHours, calendarMetricsPx } = useTheme().scale;
  const hours = useMemo(
    () => Array.from({ length: calendarHours.perDay }, (_, hour) => hour),
    [calendarHours.perDay],
  );
  const openingScroll = calendarHours.opensAt * calendarMetricsPx.hourHeight;

  useLayoutEffect(() => {
    if (scroller.current !== null) {
      scroller.current.scrollTop = openingScroll;
    }
  }, [openingScroll]);

  return (
    <div
      className={styles["timeGrid"]}
      data-compact={compact}
      style={variables({
        "--day-count": days.length,
        "--bar-lanes": Math.max(1, barLanes),
      })}
    >
      <div className={styles["headings"]}>
        <div className={styles["corner"]} />
        {days.map((day) => (
          <div
            key={day.key}
            className={styles["heading"]}
            data-today={day.today}
            aria-current={day.today ? "date" : undefined}
            aria-label={day.label}
          >
            {day.heading}
          </div>
        ))}
      </div>
      <div className={styles["allDay"]} role="group" aria-label="All day">
        <div className={styles["allDayLabel"]}>All day</div>
        <div className={styles["allDayLanes"]}>
          {days.map((day, column) => (
            <button
              key={day.key}
              type="button"
              tabIndex={-1}
              className={styles["allDaySlot"]}
              aria-label={`New all-day event on ${day.label}`}
              style={variables({ "--bar-column": column + 1 })}
              onClick={() => {
                onCreate(day.key, null);
              }}
            />
          ))}
          {bars.map((bar) => (
            <Bar key={bar.key} bar={bar} />
          ))}
          {more.map((entry) => (
            <button
              key={entry.column}
              type="button"
              className={styles["barMore"]}
              style={variables({
                "--bar-column": entry.column + 1,
                "--bar-lane": entry.lane + 1,
              })}
              onClick={entry.onOpen}
            >
              {entry.label}
            </button>
          ))}
        </div>
      </div>
      <div
        ref={scroller}
        className={styles["scroller"]}
        data-testid="time-grid-scroller"
      >
        <div className={styles["hours"]}>
          <div className={styles["hourColumn"]}>
            {hours.map((hour) => (
              <div
                key={hour}
                className={styles["hourLabel"]}
                data-covered={coveredByNow(hour, nowLabel, nowHours)}
              >
                <span>{formatHourLabel(hour)}</span>
              </div>
            ))}
            {nowHours !== undefined && nowLabel !== undefined && (
              <div
                className={styles["nowLabel"]}
                style={variables({ "--now": nowHours })}
              >
                {nowLabel}
              </div>
            )}
          </div>
          {days.map((day) => (
            <div
              key={day.key}
              className={styles["dayColumn"]}
              data-today={day.today}
              data-holiday={day.holiday === true}
              role="group"
              aria-label={day.label}
            >
              {hours.map((hour) => (
                <button
                  key={hour}
                  type="button"
                  tabIndex={-1}
                  className={styles["slot"]}
                  data-free={!day.busyHours.has(hour)}
                  aria-label={`New event on ${day.label} at ${formatHourLabel(hour)}`}
                  onClick={(event) => {
                    onCreate(day.key, minuteClicked(event, hour));
                  }}
                />
              ))}
              {day.blocks.map((block) => (
                <Block key={block.key} block={block} />
              ))}
              {day.nowHours !== undefined && (
                <div
                  className={styles["now"]}
                  data-testid="now-line"
                  style={variables({ "--now": day.nowHours })}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
