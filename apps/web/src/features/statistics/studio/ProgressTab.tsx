import {
  STATISTICS_PROGRESS_MINIMUM_DAYS,
  STATISTICS_PROGRESS_WINDOW_DAYS,
} from "@lifeos/contracts";
import type { ReactElement } from "react";
import { useStatisticsInsights, useStatisticsProgress } from "../../../data";
import { ProgressCurve, useWording } from "../../../ui";
import { LoadFailure } from "../../areas/LoadFailure";
import { progressDailyOf, progressView } from "./readings-studio-view";
import styles from "./reading-tabs.module.css";
import { StudioReading } from "./StudioReading";

export function ProgressTab(): ReactElement {
  const wording = useWording();
  const statistics = wording.messages.statistics;
  const query = useStatisticsProgress(wording.language);
  const daily = useStatisticsInsights(null, wording.language);
  return (
    <StudioReading
      query={query}
      head={
        <p className={styles["question"]}>{statistics.progress.question}</p>
      }
      notes={() => [
        statistics.progress.note(
          STATISTICS_PROGRESS_WINDOW_DAYS,
          STATISTICS_PROGRESS_MINIMUM_DAYS,
        ),
        statistics.readings.intervalNote,
      ]}
      headline={(answer) => {
        if (answer.state !== "enough") {
          return null;
        }
        const view = progressView(answer, wording);
        return (
          <p className={styles["headline"]}>
            <span className={styles["count"]}>{view.better}</span>
            <span className={styles["headlineText"]}>{view.headline}</span>
          </p>
        );
      }}
    >
      {(answer) => {
        if (answer.state !== "enough") {
          return null;
        }
        if (daily.data === undefined) {
          return (
            <>
              <LoadFailure queries={[daily]} message={statistics.loadFailed} />
              {!daily.isError && <div className={styles["waiting"]} />}
            </>
          );
        }
        const view = progressView(
          answer,
          wording,
          progressDailyOf(daily.data, answer),
        );
        return (
          <>
            <ul
              className={styles["tiles"]}
              aria-label={statistics.progress.title}
            >
              {view.tiles.map((tile, order) => (
                <ProgressCurve
                  key={tile.key}
                  label={tile.label}
                  color={tile.color}
                  name={tile.name}
                  plot={tile.plot}
                  better={tile.better}
                  verdict={tile.verdict}
                  order={order}
                />
              ))}
            </ul>
            {view.waiting !== null && (
              <p className={styles["quiet"]}>{view.waiting}</p>
            )}
          </>
        );
      }}
    </StudioReading>
  );
}
