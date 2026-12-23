import type { CSSProperties, ReactElement } from "react";
import { studioSizesPx, studioTabsMotionMs } from "../../style";
import { useMediaQuery } from "../AppShell/use-media-query";
import type { ChartInsight } from "../charts/ChartFrame";
import { useChartStyle } from "../charts/use-chart-style";
import { useElementWidth } from "../GroupedList/use-element-width";
import { useThemeMediaQueries } from "../theme/ThemeProvider";
import {
  clockScaleOf,
  hourOfDay,
  placeOf,
  stageSharesOf,
  type ClockScale,
  type NightBar,
} from "./night-clock";
import styles from "./NightBars.module.css";
import { NightTooltip } from "./NightTooltip";
import { useRowPresence } from "./row-presence";
import { StageLegend, type StageLegendProps } from "./StudioBlock";
import { StudioFigure } from "./StudioFigure";
import { useActiveRow } from "./use-active-row";

export interface NightBarsWords {
  readonly night: string;
  readonly score: string;
  readonly highestScore: string;
  readonly asleep: string;
}

export interface NightBarsProps {
  title: string;
  summary: string;
  nights: readonly NightBar[];
  words: NightBarsWords;
  legend: StageLegendProps;
  stagesNote: string;
  insight?: ChartInsight | undefined;
  markedKey?: string | undefined;
  scaleNights?: readonly Pick<NightBar, "span">[] | undefined;
}

const HOUR_LABEL_WIDTH = studioSizesPx.entry + studioSizesPx.columnRoom;

const MINUTES_PER_HOUR = 60;

export function nightRowsHeight(rows: number): number {
  return rows * studioSizesPx.nightRow;
}

const keyOfNight = (night: NightBar): string => night.key;

export function hoursWithRoom(
  scale: ClockScale,
  width: number,
): readonly number[] {
  const edge = width <= 0 ? 0 : HOUR_LABEL_WIDTH / 2 / width;
  return scale.hours.filter((hour) => {
    const place = placeOf(hour * MINUTES_PER_HOUR, scale);
    return place >= edge && place <= 1 - edge;
  });
}

function percent(share: number): string {
  return `${String(share * 100)}%`;
}

function BarOfNight({
  night,
  scale,
}: {
  night: NightBar;
  scale: ClockScale;
}): ReactElement {
  if (night.span === null) {
    return <span className={styles["missing"]}>{night.withoutSpan}</span>;
  }
  const from = placeOf(night.span.from, scale);
  const to = placeOf(night.span.to, scale);
  const stages = stageSharesOf(night.stages);
  return (
    <span
      className={styles["bar"]}
      data-part="night-bar"
      style={
        {
          "--from": percent(from),
          "--length": percent(to - from),
        } as CSSProperties
      }
    >
      {stages.length === 0 ? (
        <span className={styles["stage"]} data-stage="unknown" />
      ) : (
        stages.map(({ stage, share }) => (
          <span
            key={stage}
            className={styles["stage"]}
            data-part="night-stage"
            data-stage={stage}
            style={{ "--share": String(share) } as CSSProperties}
          />
        ))
      )}
    </span>
  );
}

export function NightBars({
  title,
  summary,
  nights,
  words,
  legend,
  stagesNote,
  insight,
  markedKey,
  scaleNights = nights,
}: NightBarsProps): ReactElement {
  const { wording } = useChartStyle();
  const charts = wording.messages.charts;
  const [clock, clockWidth] = useElementWidth();
  const { index, rowHeight, reader } = useActiveRow(
    nights.length,
    studioSizesPx.nightRow,
  );
  const still = useMediaQuery(useThemeMediaQueries().reducedMotion);
  const rows = useRowPresence(nights, {
    keyOf: keyOfNight,
    still,
    leaveMs: studioTabsMotionMs.listRow,
  });
  const scale = clockScaleOf(scaleNights, clockWidth, HOUR_LABEL_WIDTH);
  const active = index === null ? undefined : nights[index];
  const read = active ?? nights[0];
  return (
    <StudioFigure
      title={title}
      summary={`${summary} ${stagesNote}`}
      insight={insight}
      aside={<StageLegend {...legend} />}
    >
      {(summaryId) => (
        <div className={styles["frame"]}>
          <div className={styles["head"]} aria-hidden="true">
            <span>{words.night}</span>
            <span>
              {words.score}
              <span className={styles["highest"]}> {words.highestScore}</span>
            </span>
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
            <span className={styles["asleep"]}>{words.asleep}</span>
          </div>
          <div className={styles["rows"]}>
            {rows.map(({ key, row: night, presence }) => (
              <div
                key={key}
                className={styles["row"]}
                data-part="night"
                data-presence={presence}
                data-current={night.current}
                data-active={presence !== "leaving" && key === active?.key}
                aria-hidden={presence === "leaving" ? true : undefined}
              >
                <span className={styles["name"]}>
                  {night.name}
                  {night.key === markedKey && (
                    <span
                      className={styles["marker"]}
                      data-part="insight-marker"
                    />
                  )}
                </span>
                <span className={styles["score"]}>{night.score}</span>
                <span className={styles["clock"]}>
                  <BarOfNight night={night} scale={scale} />
                </span>
                <span className={styles["asleep"]}>{night.asleep}</span>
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
                note={active.stages.length === 0 ? undefined : stagesNote}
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
