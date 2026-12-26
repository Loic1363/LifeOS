import {
  memo,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";
import { studioShares, studioSizesPx, studioTabsSizesPx } from "../../style";
import { useNarrowViewport } from "../AppShell/use-narrow-viewport";
import { ChartTooltip } from "../charts/ChartFrame";
import { useChartStyle } from "../charts/use-chart-style";
import { useChartWidth } from "../charts/use-chart-width";
import { EmptySurface } from "../EmptySurface/EmptySurface";
import type { MatrixMark } from "./chart-marks";
import marks from "./chart-marks.module.css";
import styles from "./DayMatrix.module.css";
import { MarkLegend, type MarkLegendProps } from "./MarkLegend";
import { NightMarkerIcon, type NightMarker } from "./NightMarkerIcon";
import type { RevealedFigure } from "./RevealHeading";
import {
  DAYS_OF_A_WEEK,
  loupeRingOf,
  matrixLayoutOf,
  monthLabelsOf,
  placeOfDay,
  type MatrixLayout,
  type MatrixPlace,
} from "./matrix-layout";
import { StudioFigure } from "./StudioFigure";
import { useReportRowPlot } from "./tabs/row-plot";
import type { FigureChip } from "./tabs/FigureChips";
import { useActiveDay } from "./use-active-day";

export interface MatrixDay {
  readonly key: string;
  readonly title: string;
  readonly month: string;
  readonly mark: MatrixMark;
  readonly valueText: string;
  readonly detail?: string | undefined;
  readonly number?: string | undefined;
  readonly marker?: NightMarker | undefined;
}

export interface MarkerKeyEntry {
  readonly marker: NightMarker;
  readonly label: string;
}

export interface MatrixReveal {
  readonly figures: readonly RevealedFigure[];
  readonly spoken: readonly string[];
  readonly infoLabel: string;
  readonly markers?: readonly MarkerKeyEntry[] | undefined;
  readonly note?: string | undefined;
}

export interface DayMatrixProps {
  titleFrom: (firstDay: MatrixDay | undefined) => string;
  summaryOf: (days: readonly MatrixDay[]) => string;
  days: readonly MatrixDay[];
  firstRow: number;
  weekdays: readonly string[];
  legend?: MarkLegendProps | undefined;
  inTabs?: boolean;
  numbered?: boolean;
  chips?: readonly FigureChip[] | undefined;
  lines?: readonly string[] | undefined;
  legendInOneRow?: boolean;
  revealed?: MatrixReveal | undefined;
  loupe?: boolean;
  emptyMessage: string;
}

interface PlotProps {
  title: string;
  summaryId: string;
  days: readonly MatrixDay[];
  weekdays: readonly string[];
  layout: MatrixLayout;
  width: number;
  fitsText: boolean;
  loupe: boolean;
}

const LEAST_DAYS = 2;

const Squares = memo(function Squares({
  days,
  firstRow,
  focusWeek,
  focusRow,
}: {
  days: readonly MatrixDay[];
  firstRow: number;
  focusWeek: number | null;
  focusRow: number | null;
}): ReactElement {
  const focus: MatrixPlace | null =
    focusWeek === null || focusRow === null
      ? null
      : { week: focusWeek, row: focusRow };
  return (
    <>
      {days.map((day, index) => (
        <span
          key={day.key}
          className={`${marks["mark"] ?? ""} ${styles["square"] ?? ""}`}
          data-part="matrix-day"
          data-mark={day.mark}
          data-today={index === days.length - 1}
          data-marked={day.marker !== undefined || undefined}
          data-ring={loupeRingOf(placeOfDay(index, firstRow), focus)}
        >
          {day.number}
          {day.marker !== undefined && (
            <NightMarkerIcon className={styles["marker"]} marker={day.marker} />
          )}
        </span>
      ))}
    </>
  );
});

function Plot({
  title,
  summaryId,
  days,
  weekdays,
  layout,
  width,
  fitsText,
  loupe,
}: PlotProps): ReactElement {
  const { wording, metrics } = useChartStyle();
  const words = wording.messages.charts;
  const { cell, gap, pitch, firstRow, names } = layout;
  useReportRowPlot({ cell, gap, rows: DAYS_OF_A_WEEK });
  const { index, reader } = useActiveDay(days.length, layout);
  const active = index === null ? undefined : days[index];
  const read = active ?? days.at(-1);
  const place = index === null ? null : placeOfDay(index, firstRow);
  const focus = loupe ? place : null;
  const namesEveryDay = pitch >= studioSizesPx.matrixName;
  return (
    <div
      className={styles["matrix"]}
      data-names={names > 0}
      data-loupe={loupe || undefined}
      data-numbers={
        cell >= studioTabsSizesPx.matrixNumber ? "regular" : "small"
      }
      style={
        {
          "--cell": `${String(cell)}px`,
          "--gap": `${String(gap)}px`,
          "--corner": `${String(cell * studioShares.matrixCorner)}px`,
          "--first-row": String(firstRow + 1),
        } as CSSProperties
      }
    >
      <div className={styles["months"]} aria-hidden="true">
        {monthLabelsOf(
          days.map(({ month }) => month),
          layout,
          metrics.tickCharacter,
        ).map(({ week, label }) => (
          <span
            key={week}
            className={styles["month"]}
            data-part="matrix-month"
            style={{ "--week": String(week) } as CSSProperties}
          >
            {label}
          </span>
        ))}
      </div>
      {names > 0 && (
        <div className={styles["names"]} aria-hidden="true">
          {weekdays.map((name, row) => (
            <span key={name} className={styles["name"]}>
              {(namesEveryDay || row % 2 === 0) && name}
            </span>
          ))}
        </div>
      )}
      <div className={styles["area"]}>
        <div className={styles["squares"]} aria-hidden="true">
          <Squares
            days={days}
            firstRow={firstRow}
            focusWeek={focus?.week ?? null}
            focusRow={focus?.row ?? null}
          />
        </div>
        <div
          className={styles["reader"]}
          aria-label={words.dayByDay(title)}
          aria-describedby={summaryId}
          aria-valuetext={
            read === undefined
              ? undefined
              : words.reading(
                  read.title,
                  read.detail === undefined
                    ? read.valueText
                    : `${read.valueText} · ${read.detail}`,
                )
          }
          {...reader}
        />
        {active !== undefined && place !== null && (
          <>
            <span
              className={styles["active"]}
              data-part="matrix-active"
              style={
                {
                  "--week": String(place.week),
                  "--row": String(place.row),
                } as CSSProperties
              }
            />
            <ChartTooltip
              lead={active.title}
              value={active.valueText}
              detail={active.detail}
              fitsText={fitsText}
              x={place.week * pitch + cell / 2}
              y={place.row * pitch}
              plotWidth={width - names}
            />
          </>
        )}
      </div>
    </div>
  );
}

function MatrixKey({
  legend,
  markers,
  note,
}: {
  legend: MarkLegendProps | undefined;
  markers: MatrixReveal["markers"];
  note: MatrixReveal["note"];
}): ReactNode {
  return (
    <>
      {note !== undefined && (
        <p className={styles["keyNote"]} data-part="key-note">
          {note}
        </p>
      )}
      {legend !== undefined && <MarkLegend {...legend} stacked />}
      {markers !== undefined && (
        <ul className={styles["markerKey"]} data-part="marker-key">
          {markers.map(({ marker, label }) => (
            <li key={marker} className={styles["markerEntry"]}>
              <span className={styles["keyIcon"]}>
                <NightMarkerIcon marker={marker} />
              </span>
              {label}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function DayMatrix({
  titleFrom,
  summaryOf,
  days,
  firstRow,
  weekdays,
  legend,
  inTabs = false,
  numbered = false,
  chips,
  lines,
  legendInOneRow = inTabs,
  revealed,
  loupe = false,
  emptyMessage,
}: DayMatrixProps): ReactElement {
  const [area, width] = useChartWidth();
  const onPhone = useNarrowViewport();
  const layout = matrixLayoutOf({
    days: days.length,
    firstRow,
    width,
    onPhone,
    inTabs,
    numbered,
  });
  const shown = days.slice(layout.hiddenDays);
  const title = titleFrom(shown[0]);
  const drawn = days.length >= LEAST_DAYS;
  return (
    <StudioFigure
      title={title}
      summary={summaryOf(shown)}
      chips={revealed === undefined ? chips : undefined}
      lines={revealed === undefined ? lines : undefined}
      revealed={
        revealed === undefined
          ? undefined
          : {
              figures: revealed.figures,
              spoken: revealed.spoken,
              infoLabel: revealed.infoLabel,
              info: (
                <MatrixKey
                  legend={legend}
                  markers={revealed.markers}
                  note={revealed.note}
                />
              ),
            }
      }
      aside={
        drawn && legend !== undefined && revealed === undefined ? (
          <MarkLegend {...legend} inOneRow={legendInOneRow} />
        ) : undefined
      }
    >
      {(summaryId) => (
        <div ref={area}>
          {drawn ? (
            <Plot
              title={title}
              summaryId={summaryId}
              days={shown}
              weekdays={weekdays}
              layout={layout}
              width={width}
              fitsText={inTabs}
              loupe={loupe}
            />
          ) : (
            <EmptySurface message={emptyMessage} size="sm" />
          )}
        </div>
      )}
    </StudioFigure>
  );
}
