import {
  STATISTICS_PROGRESS_MINIMUM_DAYS,
  STATISTICS_PROGRESS_WINDOW_DAYS,
  STATISTICS_SERIES,
} from "@lifeos/contracts";
import { useMemo, type ReactElement } from "react";
import { useStatisticsProgress } from "../../data";
import { ComparisonTable } from "./ComparisonTable";
import type { InsightsTabNavigation } from "./InsightsFrame";
import { ReadingFrame } from "./ReadingFrame";
import { progressGroups } from "./readings-view";
import { useWording } from "../../ui";

export function ProgressPage({
  asked,
  onTab,
}: InsightsTabNavigation): ReactElement {
  const wording = useWording();
  const words = wording.messages.statistics;
  const query = useStatisticsProgress(wording.language);
  const { data } = query;
  const groups = useMemo(
    () => (data === undefined ? null : progressGroups(data, wording)),
    [data, wording],
  );
  return (
    <ReadingFrame
      tab="progress"
      query={query}
      asked={asked}
      onTab={onTab}
      question={words.progress.question}
      sentenceOf={({ sentence }) => sentence}
      notes={() => [
        words.progress.note(
          STATISTICS_PROGRESS_WINDOW_DAYS,
          STATISTICS_PROGRESS_MINIMUM_DAYS,
        ),
        words.readings.intervalNote,
      ]}
    >
      {(answer) =>
        (answer === undefined || answer.areas.length > 0) && (
          <ComparisonTable
            label={words.progress.title}
            headings={{
              name: words.readings.seriesHeading,
              difference: words.progress.change,
              first: words.progress.first,
              second: words.progress.last,
            }}
            groups={groups}
            waitingRows={STATISTICS_SERIES.length}
          />
        )
      }
    </ReadingFrame>
  );
}
