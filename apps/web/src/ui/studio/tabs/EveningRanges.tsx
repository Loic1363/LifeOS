import { useRef, useState, type CSSProperties, type ReactElement } from "react";
import {
  studioTabsMotionMs,
  studioTabsRadiiPx,
  studioTabsSizesPx,
} from "../../../style";
import { ChartTooltip } from "../../charts/ChartFrame";
import { useChartWidth } from "../../charts/use-chart-width";
import { EmptySurface } from "../../EmptySurface/EmptySurface";
import { StudioFigure } from "../StudioFigure";
import styles from "./EveningRanges.module.css";
import { GROWN_ATTRIBUTE, useBarGrowth } from "./use-bar-growth";

export interface EveningRange {
  readonly key: string;
  readonly dateText: string;
  readonly from: number;
  readonly to: number;
  readonly late: boolean;
  readonly lead: string;
  readonly valueText: string;
}

export interface EveningRangesProps {
  title: string;
  summary: string;
  ranges: readonly EveningRange[];
  info: { readonly label: string; readonly text: string };
  emptyMessage: string;
  hourLabel: (hour: number) => string;
}

const MINUTES_PER_HOUR = 60;
const HOURS_PER_DAY = 24;
export const EVENING_AXIS = { from: 17 * 60, to: 30 * 60 } as const;
const WIDE_STEP_HOURS = 2;
const NARROW_STEP_HOURS = 4;
const HOUR_LABEL_ROOM = 44;

export function axisShareOf(minute: number): number {
  const clamped = Math.min(
    EVENING_AXIS.to,
    Math.max(EVENING_AXIS.from, minute),
  );
  return (clamped - EVENING_AXIS.from) / (EVENING_AXIS.to - EVENING_AXIS.from);
}

export function axisHours(width: number): readonly number[] {
  const first = EVENING_AXIS.from / MINUTES_PER_HOUR;
  const last = EVENING_AXIS.to / MINUTES_PER_HOUR;
  const wideCount = (last - first) / WIDE_STEP_HOURS;
  const step =
    width / wideCount >= HOUR_LABEL_ROOM ? WIDE_STEP_HOURS : NARROW_STEP_HOURS;
  const hours: number[] = [];
  for (let hour = first + 1; hour <= last; hour += step) {
    hours.push(hour);
  }
  return hours;
}

export function EveningRanges({
  title,
  summary,
  ranges,
  info,
  emptyMessage,
  hourLabel,
}: EveningRangesProps): ReactElement {
  const field = useRef<HTMLUListElement>(null);
  const [area, width] = useChartWidth();
  const [active, setActive] = useState<number | null>(null);
  useBarGrowth(field, {
    side: "left",
    step: studioTabsMotionMs.rangeStep,
    corner: studioTabsRadiiPx.eveningBar,
    replayKey: ranges.map(({ key }) => key).join(","),
  });
  const plotWidth = Math.max(0, width - studioTabsSizesPx.eveningDate);
  const pointed = active === null ? undefined : ranges[active];
  return (
    <StudioFigure
      title={title}
      summary={summary}
      revealed={{
        figures: [],
        spoken: [],
        infoLabel: info.label,
        info: info.text,
      }}
    >
      {() => (
        <div ref={area} className={styles["field"]}>
          {ranges.length === 0 ? (
            <EmptySurface message={emptyMessage} size="sm" />
          ) : (
            <>
              <div className={styles["axis"]} aria-hidden="true">
                <span />
                <span className={styles["hours"]}>
                  {axisHours(plotWidth).map((hour) => (
                    <span
                      key={hour}
                      className={styles["hour"]}
                      style={
                        {
                          "--at": String(axisShareOf(hour * MINUTES_PER_HOUR)),
                        } as CSSProperties
                      }
                    >
                      {hourLabel(hour % HOURS_PER_DAY)}
                    </span>
                  ))}
                </span>
              </div>
              <ul
                ref={field}
                className={styles["rows"]}
                data-part="evening-ranges"
                data-pointing={active !== null}
                onPointerLeave={() => {
                  setActive(null);
                }}
              >
                {ranges.map((range, order) => {
                  const from = axisShareOf(range.from);
                  const to = axisShareOf(range.to);
                  return (
                    <li
                      key={range.key}
                      className={styles["row"]}
                      data-active={order === active}
                      data-part="evening-range"
                      tabIndex={0}
                      aria-label={`${range.lead} · ${range.valueText}`}
                      onPointerEnter={() => {
                        setActive(order);
                      }}
                      onFocus={() => {
                        setActive(order);
                      }}
                      onBlur={() => {
                        setActive(null);
                      }}
                    >
                      <span className={styles["date"]} aria-hidden="true">
                        {range.dateText}
                      </span>
                      <span className={styles["track"]} aria-hidden="true">
                        <span
                          className={styles["range"]}
                          data-late={range.late}
                          {...{ [GROWN_ATTRIBUTE]: order }}
                          style={
                            {
                              "--from": String(from),
                              "--length": String(to - from),
                            } as CSSProperties
                          }
                        />
                      </span>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
          {pointed !== undefined && active !== null && (
            <ChartTooltip
              lead={pointed.lead}
              value={pointed.valueText}
              wraps
              x={
                studioTabsSizesPx.eveningDate +
                plotWidth *
                  ((axisShareOf(pointed.from) + axisShareOf(pointed.to)) / 2)
              }
              y={(active + 1) * studioTabsSizesPx.eveningRow}
              plotWidth={width}
            />
          )}
        </div>
      )}
    </StudioFigure>
  );
}
