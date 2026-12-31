import type { StatisticsReadingState } from "@lifeos/contracts";
import type { ReactElement, ReactNode } from "react";
import type { ServerState } from "../../../data";
import { EmptySurface, useWording } from "../../../ui";
import { LoadFailure } from "../../areas/LoadFailure";
import { noDataMessage } from "../insights-view";
import { sinceStart, type CountedPeriod } from "../readings-view";
import styles from "./reading-tabs.module.css";

type ReadingAnswer = CountedPeriod & {
  readonly state: StatisticsReadingState;
  readonly sentence: string;
};

export interface StudioReadingProps<Answer extends ReadingAnswer> {
  query: ServerState<Answer>;
  head: ReactNode;
  notes: (answer: Answer | undefined) => readonly (string | null)[];
  children: (answer: Answer) => ReactNode;
}

export function StudioReading<Answer extends ReadingAnswer>({
  query,
  head,
  notes,
  children,
}: StudioReadingProps<Answer>): ReactElement {
  const wording = useWording();
  const { data } = query;
  return (
    <div
      className={styles["reading"]}
      data-state={data?.state ?? "loading"}
      data-refreshing={query.isPlaceholderData}
      aria-busy={data === undefined || query.isPlaceholderData}
    >
      <LoadFailure
        queries={[query]}
        message={wording.messages.statistics.loadFailed}
      />
      <div className={styles["head"]}>{head}</div>
      {data?.state === "noData" ? (
        <EmptySurface
          message={noDataMessage(sinceStart(data), wording)}
          size="lg"
        />
      ) : (
        <>
          <p className={styles["sentence"]} role="status">
            {data?.sentence ?? ""}
          </p>
          {data === undefined
            ? !query.isError && <div className={styles["waiting"]} />
            : children(data)}
          <div className={styles["notes"]}>
            {notes(data).map(
              (note) =>
                note !== null && (
                  <p key={note} className={styles["note"]}>
                    {note}
                  </p>
                ),
            )}
          </div>
        </>
      )}
    </div>
  );
}
