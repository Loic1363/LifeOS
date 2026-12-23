import type { CSSProperties, ReactElement, ReactNode } from "react";
import { studioSizesPx, studioTabsSizesPx } from "../../../style";
import { useChartStyle } from "../../charts/use-chart-style";
import { useElementWidth } from "../../GroupedList/use-element-width";
import { hoursWithRoom } from "../NightBars";
import {
  clockScaleOf,
  hourOfDay,
  placeOf,
  type NightSpan,
} from "../night-clock";
import { NightTooltip } from "../NightTooltip";
import { StudioFigure } from "../StudioFigure";
import { useActiveRow } from "../use-active-row";
import styles from "./NightRanges.module.css";

export interface NightRange {
  readonly key: string;
  readonly name: string;
  readonly title: string;
  readonly span: NightSpan | null;
  readonly late: boolean;
  readonly valueText: string;
  readonly current: boolean;
}

export interface NightRangesProps {
  title: string;
  summary: string;
  nights: readonly NightRange[];
  aside?: ReactNode;
  withoutSpan: string;
}

const MINUTES_PER_HOUR = 60;

const HOUR_LABEL_WIDTH = studioSizesPx.entry + studioSizesPx.columnRoom;

function percent(share: number): string {
  return `${String(share * 100)}%`;
}

export function NightRanges({
  title,
  summary,
  nights,
  aside,
  withoutSpan,
}: NightRangesProps): ReactElement {
  const { wording } = useChartStyle();
  const charts = wording.messages.charts;
  const [clock, clockWidth] = useElementWidth();
  const { index, rowHeight, reader } = useActiveRow(
    nights.length,
    studioTabsSizesPx.rangeRow,
  );
  const scale = clockScaleOf(nights, clockWidth, HOUR_LABEL_WIDTH);
  const active = index === null ? undefined : nights[index];
  const read = active ?? nights[0];
  return (
    <StudioFigure title={title} summary={summary} aside={aside}>
      {(summaryId) => (
        <div className={styles["frame"]}>
          <div className={styles["head"]} aria-hidden="true">
            <span />
            <div ref={clock} className={styles["hours"]}>
              {hoursWithRoom(scale, clockWidth).map((hour) => (
                <span
                  key={hour}
                  className={styles["hour"]}
                  style={
                    {
                      "--from": percent(
                        placeOf(hour * MINUTES_PER_HOUR, scale),
                      ),
                    } as CSSProperties
                  }
                >
                  {wording.formats.formatHourLabel(hourOfDay(hour))}
                </span>
              ))}
            </div>
          </div>
          <div className={styles["rows"]}>
            {nights.map((night) => (
              <div
                key={night.key}
                className={styles["row"]}
                data-part="night-range"
                data-current={night.current}
                data-active={night === active}
                aria-hidden="true"
              >
                <span className={styles["name"]}>{night.name}</span>
                <span className={styles["clock"]}>
                  {night.span === null ? (
                    <span className={styles["missing"]}>{withoutSpan}</span>
                  ) : (
                    <span
                      className={styles["range"]}
                      data-late={night.late}
                      style={
                        {
                          "--from": percent(placeOf(night.span.from, scale)),
                          "--length": percent(
                            placeOf(night.span.to, scale) -
                              placeOf(night.span.from, scale),
                          ),
                        } as CSSProperties
                      }
                    />
                  )}
                </span>
              </div>
            ))}
            <div
              className={styles["reader"]}
              aria-label={charts.dayByDay(title)}
              aria-describedby={summaryId}
              aria-valuetext={
                read === undefined
                  ? undefined
                  : charts.reading(read.title, read.valueText)
              }
              {...reader}
            />
            {active !== undefined && index !== null && (
              <NightTooltip
                lead={active.title}
                value={active.valueText}
                row={index}
                rows={nights.length}
                rowHeight={rowHeight}
              />
            )}
          </div>
        </div>
      )}
    </StudioFigure>
  );
}
