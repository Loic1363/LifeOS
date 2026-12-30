import { STATISTICS_COMPARISON_MINIMUM_DAYS } from "@lifeos/contracts";
import type { CSSProperties, ReactElement } from "react";
import { useStatisticsBestDays, useStatisticsDrivers } from "../../../data";
import {
  ComparedRows,
  PillMenu,
  StudioSegments,
  useWording,
  type StudioSpan,
} from "../../../ui";
import { INSIGHTS_MEASURE_PARAMETER } from "../insights-tabs";
import {
  bestDayChoices,
  bestDayMeasureOf,
  driversMeasureOf,
  measureChoices,
} from "../reading-choices";
import { bestDaysCounts, skippedText } from "../readings-view";
import type { InsightsAddress } from "../styled-insights";
import { bestDayGroups, habitRows } from "./readings-studio-view";
import { seriesColorOf } from "./series-colors";
import styles from "./reading-tabs.module.css";
import { StudioReading } from "./StudioReading";
import {
  DRIVERS_MODES,
  driversModeOf,
  pageOfMode,
} from "./studio-insights-tabs";

export interface DriversTabProps {
  address: InsightsAddress;
  span: StudioSpan;
}

function isNarrow(span: StudioSpan): boolean {
  return span === "phone" || span === "single";
}

function Habits({ address, span }: DriversTabProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioInsights.drivers;
  const statistics = wording.messages.statistics;
  const measure = driversMeasureOf(address.read(INSIGHTS_MEASURE_PARAMETER));
  const query = useStatisticsDrivers(measure, wording.language);
  const color = seriesColorOf(measure);
  return (
    <StudioReading
      query={query}
      head={
        <>
          <p className={styles["question"]}>{words.question}</p>
          <PillMenu
            label={statistics.drivers.measure}
            value={measure}
            options={measureChoices(wording)}
            onChange={(chosen) => {
              address.change(INSIGHTS_MEASURE_PARAMETER, chosen);
            }}
          />
          <span className={styles["legend"]} aria-hidden="true">
            <span className={styles["key"]}>
              <span className={styles["keyDot"]} />
              {words.without}
            </span>
            <span className={styles["key"]}>
              <span
                className={styles["keyDot"]}
                style={{ "--tone": color } as CSSProperties}
              />
              {words.with}
            </span>
          </span>
        </>
      }
      notes={(answer) => [
        answer === undefined ? null : skippedText(answer, wording),
        statistics.drivers.note(STATISTICS_COMPARISON_MINIMUM_DAYS),
        statistics.readings.adjustedDifferenceNote,
        statistics.readings.adjustedIntervalNote,
      ]}
    >
      {(answer) => (
        <ComparedRows
          label={statistics.drivers.title}
          rows={habitRows(answer, wording)}
          color={color}
          firstLabel={words.with}
          secondLabel={words.without}
          uncertain={words.uncertain}
          narrow={isNarrow(span)}
        />
      )}
    </StudioReading>
  );
}

function BestDays({ address, span }: DriversTabProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioInsights.drivers;
  const statistics = wording.messages.statistics;
  const measure = bestDayMeasureOf(address.read(INSIGHTS_MEASURE_PARAMETER));
  const query = useStatisticsBestDays(measure, wording.language);
  return (
    <StudioReading
      query={query}
      head={
        <>
          <p className={styles["question"]}>{statistics.bestDays.question}</p>
          <PillMenu
            label={statistics.bestDays.goodDay}
            value={measure}
            options={bestDayChoices(wording)}
            onChange={(chosen) => {
              address.change(INSIGHTS_MEASURE_PARAMETER, chosen);
            }}
          />
        </>
      }
      notes={(answer) => [
        answer === undefined ? null : bestDaysCounts(answer, wording),
        statistics.bestDays.note,
        statistics.readings.adjustedDifferenceNote,
        statistics.readings.adjustedIntervalNote,
      ]}
    >
      {(answer) =>
        bestDayGroups(answer, wording).map((group) => (
          <section
            key={group.key}
            aria-label={group.label ?? statistics.bestDays.title}
          >
            {group.label !== null && (
              <h3 className={styles["groupTitle"]}>{group.label}</h3>
            )}
            <ComparedRows
              label={group.label ?? statistics.bestDays.title}
              rows={group.rows}
              color={seriesColorOf(measure)}
              firstLabel={words.best}
              secondLabel={words.worst}
              uncertain={words.uncertain}
              narrow={isNarrow(span)}
            />
          </section>
        ))
      }
    </StudioReading>
  );
}

export function DriversTab({ address, span }: DriversTabProps): ReactElement {
  const words = useWording().messages.studioInsights.drivers;
  const mode = driversModeOf(address.page);
  return (
    <div className={styles["reading"]}>
      <div className={styles["head"]}>
        <StudioSegments
          label={words.modes}
          segments={DRIVERS_MODES.map((key) => ({
            key,
            label: words[key],
            name: words[key],
          }))}
          chosen={mode}
          onChoose={(chosen) => {
            address.open(pageOfMode(chosen));
          }}
        />
      </div>
      {mode === "habits" ? (
        <Habits address={address} span={span} />
      ) : (
        <BestDays address={address} span={span} />
      )}
    </div>
  );
}
