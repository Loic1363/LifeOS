import type { StatisticsReadingState } from "@lifeos/contracts";
import type { ReactElement, ReactNode } from "react";
import type { ServerState } from "../../../data";
import { EmptySurface, MeasureNotes, useWording } from "../../../ui";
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
  notes: (answer: Answer) => readonly (string | null)[];
  headline?: ((answer: Answer) => ReactNode) | undefined;
  children: (answer: Answer) => ReactNode;
}

function NotedLine({
  notes,
  children,
}: {
  notes: ReactNode;
  children: ReactNode;
}): ReactElement {
  return (
    <div className={styles["notedLine"]}>
      {children}
      {notes}
    </div>
  );
}

export function StudioReading<Answer extends ReadingAnswer>({
  query,
  head,
  notes,
  headline,
  children,
}: StudioReadingProps<Answer>): ReactElement {
  const wording = useWording();
  const { data } = query;
  const shownHeadline =
    data === undefined || headline === undefined ? null : headline(data);
  const notesButton =
    data === undefined ? null : (
      <MeasureNotes
        label={wording.messages.studioInsights.notes.button}
        lines={notes(data).flatMap((note) => (note === null ? [] : [note]))}
      />
    );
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
          <NotedLine notes={shownHeadline === null ? notesButton : null}>
            <p className={styles["sentence"]} role="status">
              {data?.sentence ?? ""}
            </p>
          </NotedLine>
          {shownHeadline !== null && (
            <NotedLine notes={notesButton}>{shownHeadline}</NotedLine>
          )}
          {data === undefined
            ? !query.isError && <div className={styles["waiting"]} />
            : children(data)}
        </>
      )}
    </div>
  );
}
