import { useId, type ReactElement } from "react";
import { useEnglishWeek } from "../../data";
import { ProgressTrack } from "../../ui";
import { LoadFailure } from "../areas/LoadFailure";
import { englishWeekView } from "./video-view";
import styles from "./videos.module.css";

export const ENGLISH_WEEK_TITLE = "English this week";

export function EnglishWeekBand(): ReactElement {
  const week = useEnglishWeek();
  const titleId = useId();
  const view = week.data === undefined ? null : englishWeekView(week.data);
  return (
    <div className={styles["week"]} role="group" aria-labelledby={titleId}>
      <LoadFailure
        queries={[week]}
        message="Couldn't load the English time of the week"
      />
      <div className={styles["weekHeader"]}>
        <h2 id={titleId} className={styles["weekTitle"]}>
          {ENGLISH_WEEK_TITLE}
        </h2>
        {view !== null && <p className={styles["weekSpan"]}>{view.span}</p>}
      </div>
      {view !== null && (
        <>
          <p className={styles["weekTotal"]}>{view.total}</p>
          <ProgressTrack
            fraction={view.fraction}
            valueText={view.total}
            labelledBy={titleId}
            area="learning"
          />
          <p className={styles["weekParts"]}>
            <span>{view.parts}</span>
            <span className={styles["weekNote"]}>{view.note}</span>
          </p>
        </>
      )}
    </div>
  );
}
