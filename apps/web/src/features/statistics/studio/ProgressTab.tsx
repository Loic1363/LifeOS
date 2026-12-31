import {
  STATISTICS_PROGRESS_MINIMUM_DAYS,
  STATISTICS_PROGRESS_WINDOW_DAYS,
} from "@lifeos/contracts";
import type { ReactElement } from "react";
import { useStatisticsProgress } from "../../../data";
import { ProgressCurve, useWording } from "../../../ui";
import { progressView } from "./readings-studio-view";
import styles from "./reading-tabs.module.css";
import { StudioReading } from "./StudioReading";

export function ProgressTab(): ReactElement {
  const wording = useWording();
  const statistics = wording.messages.statistics;
  const query = useStatisticsProgress(wording.language);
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
    >
      {(answer) => {
        if (answer.state !== "enough") {
          return null;
        }
        const view = progressView(answer, wording);
        return (
          <>
            <p className={styles["headline"]}>
              <span className={styles["count"]}>{view.better}</span>
              <span className={styles["headlineText"]}>{view.headline}</span>
            </p>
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
                  firstText={tile.firstText}
                  lastText={tile.lastText}
                  rises={tile.rises}
                  better={tile.better}
                  verdict={tile.verdict}
                  order={order}
                />
              ))}
            </ul>
          </>
        );
      }}
    </StudioReading>
  );
}
