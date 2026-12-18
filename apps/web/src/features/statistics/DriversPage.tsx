import { STATISTICS_HABITS, type StatisticsSeriesKey } from "@lifeos/contracts";
import { useMemo, type ReactElement } from "react";
import { useStatisticsDrivers } from "../../data";
import { PillMenu } from "../../ui";
import { ComparisonTable } from "./ComparisonTable";
import type { InsightsTabNavigation } from "./InsightsFrame";
import { MEASURE_CHOICES } from "./reading-choices";
import { ReadingFrame } from "./ReadingFrame";
import {
  ADJUSTED_DIFFERENCE_NOTE,
  ADJUSTED_INTERVAL_NOTE,
  DRIVERS_NOTE,
  DRIVERS_QUESTION,
  DRIVERS_TITLE,
  driversGroups,
  skippedText,
} from "./readings-view";

const HEADINGS = {
  name: "Habit",
  difference: "Difference",
  first: "After it",
  second: "Without it",
} as const;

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
  const query = useStatisticsDrivers(measure);
  const { data } = query;
  const groups = useMemo(
    () => (data === undefined ? null : driversGroups(data)),
    [data],
  );
  return (
    <ReadingFrame
      tab="drivers"
      query={query}
      asked={asked}
      onTab={onTab}
      question={DRIVERS_QUESTION}
      picker={
        <PillMenu
          label="Measure"
          value={measure}
          options={MEASURE_CHOICES}
          onChange={onMeasure}
        />
      }
      sentenceOf={({ sentence }) => sentence}
      notes={(answer) => [
        answer === undefined ? null : skippedText(answer),
        DRIVERS_NOTE,
        ADJUSTED_DIFFERENCE_NOTE,
        ADJUSTED_INTERVAL_NOTE,
      ]}
    >
      {() => (
        <ComparisonTable
          label={DRIVERS_TITLE}
          headings={HEADINGS}
          groups={groups}
          waitingRows={STATISTICS_HABITS.length}
          withBars
        />
      )}
    </ReadingFrame>
  );
}
