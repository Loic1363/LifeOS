import type { StatisticsInsightsResponse } from "@lifeos/contracts";
import { useId, useMemo, useState, type ReactElement } from "react";
import { useStatisticsInsights } from "../../../data";
import {
  EmptySurface,
  LinkButton,
  LinkMatrix,
  useWording,
  type StudioSpan,
} from "../../../ui";
import { LoadFailure } from "../../areas/LoadFailure";
import {
  longerPeriodText,
  noDataMessage,
  noLinkMessage,
  shortPeriodNote,
} from "../insights-view";
import type { InsightsAddress } from "../styled-insights";
import { chosenLinkOf, linkKeyOf, linkMatrixView } from "./link-matrix-view";
import { PairDetail } from "./PairDetail";
import { pairView } from "./pair-view";
import styles from "./overview.module.css";

export interface OverviewTabProps {
  address: InsightsAddress;
  span: StudioSpan;
}

function Links({
  answer,
  span,
  onAsked,
}: {
  answer: StatisticsInsightsResponse;
  span: StudioSpan;
  onAsked: InsightsAddress["onAsked"];
}): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioInsights.overview;
  const titleId = useId();
  const [chosen, setChosen] = useState<string | null>(null);
  const matrix = useMemo(
    () => linkMatrixView(answer.links, wording),
    [answer.links, wording],
  );
  const link = chosenLinkOf(answer.links, chosen);
  const pair = useMemo(
    () => (link === null ? null : pairView(link, answer.series, wording)),
    [link, answer.series, wording],
  );
  const message = noLinkMessage(answer, wording);
  const shortNote = shortPeriodNote(answer, wording);
  const longerPeriod = longerPeriodText(answer, wording);
  return (
    <div
      className={styles["links"]}
      data-span={span === "phone" || span === "single" ? "stacked" : "split"}
    >
      <section className={styles["matrixSide"]} aria-labelledby={titleId}>
        <div className={styles["matrixHead"]}>
          <h2 id={titleId} className={styles["heading"]}>
            {words.matrix}
          </h2>
          <p className={styles["quiet"]}>{words.matrixLine}</p>
        </div>
        {matrix !== null && (
          <LinkMatrix
            label={words.matrix}
            rows={matrix.rows}
            columns={matrix.columns}
            cells={matrix.cells}
            chosen={link === null ? null : linkKeyOf(link)}
            legend={{
              together: wording.messages.studioInsights.directions.together,
              opposite: wording.messages.studioInsights.directions.opposite,
              larger: words.larger,
            }}
            onChoose={setChosen}
          />
        )}
        {message !== null && <p className={styles["message"]}>{message}</p>}
        {shortNote !== null && (
          <p className={styles["quiet"]}>
            {shortNote}
            {longerPeriod !== null && (
              <>
                {" "}
                <LinkButton
                  onClick={() => {
                    onAsked(null);
                  }}
                >
                  {longerPeriod}
                </LinkButton>
              </>
            )}
          </p>
        )}
      </section>
      {link !== null && pair !== null && (
        <PairDetail pair={pair} pairKey={linkKeyOf(link)} />
      )}
    </div>
  );
}

export function OverviewTab({ address, span }: OverviewTabProps): ReactElement {
  const wording = useWording();
  const query = useStatisticsInsights(address.asked, wording.language);
  const answer = query.data;

  if (answer?.readiness.state === "noData") {
    return (
      <>
        <LoadFailure
          queries={[query]}
          message={wording.messages.statistics.loadFailed}
        />
        <EmptySurface message={noDataMessage(answer, wording)} size="lg" />
      </>
    );
  }
  return (
    <div
      className={styles["overview"]}
      data-state={answer?.readiness.state ?? "loading"}
      data-refreshing={query.isPlaceholderData}
      aria-busy={answer === undefined || query.isPlaceholderData}
    >
      <LoadFailure
        queries={[query]}
        message={wording.messages.statistics.loadFailed}
      />
      {answer === undefined ? (
        !query.isError && <div className={styles["waiting"]} />
      ) : (
        <Links answer={answer} span={span} onAsked={address.onAsked} />
      )}
    </div>
  );
}
