import { STATISTICS_SERIES } from "@lifeos/contracts";
import { useMemo, type ReactElement } from "react";
import { useStatisticsProgress } from "../../data";
import { ComparisonTable } from "./ComparisonTable";
import type { InsightsTabNavigation } from "./InsightsFrame";
import { ReadingFrame } from "./ReadingFrame";
import {
  INTERVAL_NOTE,
  PROGRESS_NOTE,
  PROGRESS_QUESTION,
  PROGRESS_TITLE,
  progressGroups,
} from "./readings-view";

const HEADINGS = {
  name: "Series",
  difference: "Change",
  first: "First 14 days",
  second: "Last 14 days",
} as const;

export function ProgressPage({
  asked,
  onTab,
}: InsightsTabNavigation): ReactElement {
  const query = useStatisticsProgress();
  const { data } = query;
  const groups = useMemo(
    () => (data === undefined ? null : progressGroups(data)),
    [data],
  );
  return (
    <ReadingFrame
      tab="progress"
      query={query}
      asked={asked}
      onTab={onTab}
      question={PROGRESS_QUESTION}
      sentenceOf={({ sentence }) => sentence}
      notes={() => [PROGRESS_NOTE, INTERVAL_NOTE]}
    >
      {(answer) =>
        (answer === undefined || answer.areas.length > 0) && (
          <ComparisonTable
            label={PROGRESS_TITLE}
            headings={HEADINGS}
            groups={groups}
            waitingRows={STATISTICS_SERIES.length}
          />
        )
      }
    </ReadingFrame>
  );
}
