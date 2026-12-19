import {
  STATISTICS_COMPARISON_MINIMUM_DAYS,
  STATISTICS_HABITS,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import { useMemo, type ReactElement } from "react";
import { useStatisticsDrivers } from "../../data";
import { PillMenu, useWording } from "../../ui";
import { ComparisonTable } from "./ComparisonTable";
import type { InsightsTabNavigation } from "./InsightsFrame";
import { measureChoices } from "./reading-choices";
import { ReadingFrame } from "./ReadingFrame";
import { driversGroups, skippedText } from "./readings-view";

export interface DriversPageProps extends InsightsTabNavigation {
  measure: StatisticsSeriesKey;
  onMeasure: (measure: StatisticsSeriesKey) => void;
}

export function DriversPage({
  asked,
  onTab,
  measure,
  onMeasure,
}: DriversPageProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.statistics;
  const query = useStatisticsDrivers(measure, wording.language);
  const { data } = query;
  const groups = useMemo(
    () => (data === undefined ? null : driversGroups(data, wording)),
    [data, wording],
  );
  return (
    <ReadingFrame
      tab="drivers"
      query={query}
      asked={asked}
      onTab={onTab}
      question={words.drivers.question}
      picker={
        <PillMenu
          label={words.drivers.measure}
          value={measure}
          options={measureChoices(wording)}
          onChange={onMeasure}
        />
      }
      sentenceOf={({ sentence }) => sentence}
      notes={(answer) => [
        answer === undefined ? null : skippedText(answer, wording),
        words.drivers.note(STATISTICS_COMPARISON_MINIMUM_DAYS),
        words.readings.adjustedDifferenceNote,
        words.readings.adjustedIntervalNote,
      ]}
    >
      {() => (
        <ComparisonTable
          label={words.drivers.title}
          headings={{
            name: words.drivers.habit,
            difference: words.readings.difference,
            first: words.drivers.after,
            second: words.drivers.without,
          }}
          groups={groups}
          waitingRows={STATISTICS_HABITS.length}
          withBars
        />
      )}
    </ReadingFrame>
  );
}
