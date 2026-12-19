import {
  STATISTICS_SERIES,
  type StatisticsBestDayMeasure,
} from "@lifeos/contracts";
import { useMemo, type ReactElement } from "react";
import { useStatisticsBestDays } from "../../data";
import { PillMenu, useWording } from "../../ui";
import { ComparisonTable } from "./ComparisonTable";
import type { InsightsTabNavigation } from "./InsightsFrame";
import { bestDayChoices } from "./reading-choices";
import { ReadingFrame } from "./ReadingFrame";
import {
  bestDaysCounts,
  bestDaysGroups,
  bestDaysHeadings,
} from "./readings-view";

export interface BestDaysPageProps extends InsightsTabNavigation {
  measure: StatisticsBestDayMeasure;
  onMeasure: (measure: StatisticsBestDayMeasure) => void;
}

export function BestDaysPage({
  asked,
  onTab,
  measure,
  onMeasure,
}: BestDaysPageProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.statistics;
  const query = useStatisticsBestDays(measure, wording.language);
  const { data } = query;
  const groups = useMemo(
    () => (data === undefined ? null : bestDaysGroups(data, wording)),
    [data, wording],
  );
  return (
    <ReadingFrame
      tab="bestDays"
      query={query}
      asked={asked}
      onTab={onTab}
      question={words.bestDays.question}
      picker={
        <PillMenu
          label={words.bestDays.goodDay}
          value={measure}
          options={bestDayChoices(wording)}
          onChange={onMeasure}
        />
      }
      sentenceLength="long"
      sentenceOf={({ sentence }) => sentence}
      notes={(answer) => [
        answer === undefined ? null : bestDaysCounts(answer, wording),
        words.bestDays.note,
        words.readings.adjustedDifferenceNote,
        words.readings.adjustedIntervalNote,
      ]}
    >
      {(answer) =>
        (answer === undefined || answer.series.length > 0) && (
          <ComparisonTable
            label={words.bestDays.title}
            headings={{
              name: words.readings.seriesHeading,
              difference: words.readings.difference,
              ...bestDaysHeadings(answer, wording),
            }}
            groups={groups}
            waitingRows={STATISTICS_SERIES.length - 1}
          />
        )
      }
    </ReadingFrame>
  );
}
