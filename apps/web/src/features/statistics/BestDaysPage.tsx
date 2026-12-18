import {
  STATISTICS_SERIES,
  type StatisticsBestDayMeasure,
} from "@lifeos/contracts";
import { useMemo, type ReactElement } from "react";
import { useStatisticsBestDays } from "../../data";
import { PillMenu } from "../../ui";
import { ComparisonTable } from "./ComparisonTable";
import type { InsightsTabNavigation } from "./InsightsFrame";
import { BEST_DAY_CHOICES } from "./reading-choices";
import { ReadingFrame } from "./ReadingFrame";
import {
  ADJUSTED_DIFFERENCE_NOTE,
  ADJUSTED_INTERVAL_NOTE,
  BEST_DAYS_NOTE,
  BEST_DAYS_QUESTION,
  BEST_DAYS_TITLE,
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
  const query = useStatisticsBestDays(measure);
  const { data } = query;
  const groups = useMemo(
    () => (data === undefined ? null : bestDaysGroups(data)),
    [data],
  );
  return (
    <ReadingFrame
      tab="bestDays"
      query={query}
      asked={asked}
      onTab={onTab}
      question={BEST_DAYS_QUESTION}
      picker={
        <PillMenu
          label="Good day"
          value={measure}
          options={BEST_DAY_CHOICES}
          onChange={onMeasure}
        />
      }
      sentenceLength="long"
      sentenceOf={({ sentence }) => sentence}
      notes={(answer) => [
        answer === undefined ? null : bestDaysCounts(answer),
        BEST_DAYS_NOTE,
        ADJUSTED_DIFFERENCE_NOTE,
        ADJUSTED_INTERVAL_NOTE,
      ]}
    >
      {(answer) =>
        (answer === undefined || answer.series.length > 0) && (
          <ComparisonTable
            label={BEST_DAYS_TITLE}
            headings={{
              name: "Series",
              difference: "Difference",
              ...bestDaysHeadings(answer),
            }}
            groups={groups}
            waitingRows={STATISTICS_SERIES.length - 1}
          />
        )
      }
    </ReadingFrame>
  );
}
