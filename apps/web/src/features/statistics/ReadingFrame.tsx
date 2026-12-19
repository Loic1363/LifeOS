import type { StatisticsReadingState } from "@lifeos/contracts";
import type { ReactElement, ReactNode } from "react";
import type { ServerState } from "../../data";
import { EmptySurface, useTheme, useWording } from "../../ui";
import { InsightsFrame, type InsightsTabNavigation } from "./InsightsFrame";
import { periodLine } from "./insights-period";
import type { InsightsTabKey } from "./insights-tabs";
import { noDataMessage } from "./insights-view";
import styles from "./readings.module.css";
import { sinceStart, type CountedPeriod } from "./readings-view";

export type ReadingSpan = "wide" | "narrow";
export type SentenceLength = "regular" | "long";

type ReadingAnswer = CountedPeriod & {
  readonly state: StatisticsReadingState;
};

export interface ReadingFrameProps<
  Answer extends ReadingAnswer,
> extends InsightsTabNavigation {
  tab: InsightsTabKey;
  query: ServerState<Answer>;
  question: string;
  picker?: ReactNode;
  sentenceLength?: SentenceLength;
  sentenceOf: (answer: Answer) => string;
  notes: (answer: Answer | undefined) => readonly (string | null)[];
  children: (answer: Answer | undefined, span: ReadingSpan) => ReactNode;
}

export function ReadingFrame<Answer extends ReadingAnswer>({
  tab,
  query,
  asked,
  onTab,
  question,
  picker,
  sentenceLength = "regular",
  sentenceOf,
  notes,
  children,
}: ReadingFrameProps<Answer>): ReactElement {
  const wording = useWording();
  const { sizesPx } = useTheme().scale;
  const { data } = query;
  return (
    <InsightsFrame
      tab={tab}
      queries={[query]}
      asked={asked}
      onTab={onTab}
      actions={() => null}
      line={data === undefined ? "" : periodLine(sinceStart(data), wording)}
    >
      {(width) => {
        if (data?.state === "noData") {
          return (
            <EmptySurface
              message={noDataMessage(sinceStart(data), wording)}
              size="lg"
            />
          );
        }
        if (data === undefined && !query.isPending) {
          return null;
        }
        const span: ReadingSpan =
          width > 0 && width < sizesPx.insightsTwoColumns ? "narrow" : "wide";
        return (
          <div
            className={styles["content"]}
            data-state={data?.state ?? "loading"}
            data-span={span}
            data-refreshing={query.isPlaceholderData}
            aria-busy={data === undefined || query.isPlaceholderData}
          >
            <div className={styles["head"]}>
              <div className={styles["question"]}>
                <h2 className={styles["title"]}>{question}</h2>
                {picker}
              </div>
              <p
                className={styles["sentence"]}
                data-length={sentenceLength}
                role="status"
              >
                {data === undefined ? "" : sentenceOf(data)}
              </p>
            </div>
            {children(data, span)}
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
          </div>
        );
      }}
    </InsightsFrame>
  );
}
