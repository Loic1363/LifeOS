import { SCORE_MAX } from "@lifeos/contracts";
import { useId, type ReactElement } from "react";
import { useVideoLibrary } from "../../../data";
import { AreaMarker, LinkButton, SegmentedMeter } from "../../../ui";
import type { EntrySection } from "../../daily-entry/EntryPanel";
import { NO_VALUE } from "../day-kpis";
import type { TodayDayProps } from "../today-frame";
import {
  EDIT,
  LOG,
  NOTHING_LOGGED,
  NOT_LOGGED,
  loggedView,
  type LoggedRow,
} from "./atlas-logged";
import styles from "./atlas-logged.module.css";

export type AtlasLoggedTodayProps = Pick<
  TodayDayProps,
  "day" | "today" | "learning" | "gym" | "onOpenSection"
>;

function RowValue({
  row,
  onOpenSection,
}: {
  readonly row: LoggedRow;
  readonly onOpenSection: (section: EntrySection) => void;
}): ReactElement {
  switch (row.state) {
    case "text":
      return (
        <span className={styles["values"]}>
          <span className={styles["value"]}>{row.value}</span>
          {row.detail !== undefined && (
            <span className={styles["detail"]}>{row.detail}</span>
          )}
        </span>
      );
    case "score":
      return (
        <span className={styles["values"]}>
          <span className={styles["meter"]}>
            <SegmentedMeter
              label={row.name}
              value={row.score}
              maximum={SCORE_MAX}
              segments={SCORE_MAX}
              valueText={row.scoreText}
              size="sm"
            />
          </span>
          <span className={styles["value"]}>{row.scoreText}</span>
        </span>
      );
    case "empty":
      return (
        <span className={styles["values"]}>
          <span className={styles["empty"]}>{NOT_LOGGED}</span>
          <LinkButton
            label={row.logLabel}
            onClick={() => {
              onOpenSection(row.section);
            }}
          >
            {LOG}
          </LinkButton>
        </span>
      );
  }
}

export function AtlasLoggedToday({
  day,
  today,
  learning,
  gym,
  onOpenSection,
}: AtlasLoggedTodayProps): ReactElement {
  const headingId = useId();
  const videos = useVideoLibrary();
  const view = loggedView({
    day,
    today,
    learning,
    gym,
    videos: videos.data?.videos,
  });
  return (
    <section className={styles["block"]} aria-labelledby={headingId}>
      <div className={styles["head"]}>
        <h2 id={headingId} className={styles["heading"]}>
          {view.title}
        </h2>
        {view.state !== "loading" && (
          <span className={styles["action"]}>
            <LinkButton
              label={`${EDIT} the day`}
              onClick={() => {
                onOpenSection("drinks");
              }}
            >
              {EDIT}
            </LinkButton>
          </span>
        )}
      </div>
      {view.state === "loading" && <p className={styles["note"]}>{NO_VALUE}</p>}
      {view.state === "empty" && (
        <p className={styles["note"]}>
          <span>{NOTHING_LOGGED}</span>
          <LinkButton
            label="Log the day"
            onClick={() => {
              onOpenSection(view.section);
            }}
          >
            {LOG}
          </LinkButton>
        </p>
      )}
      {view.state === "listed" && (
        <ul className={styles["rows"]} aria-label={view.title}>
          {view.rows.map((row) => (
            <li
              key={row.key}
              className={styles["row"]}
              aria-label={row.name}
              data-state={row.state}
            >
              <span className={styles["name"]}>
                <AreaMarker area={row.area} />
                {row.name}
              </span>
              <RowValue row={row} onOpenSection={onOpenSection} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
