import { SCORE_MAX } from "@lifeos/contracts";
import { useId, type ReactElement } from "react";
import { useVideoLibrary } from "../../../data";
import {
  AreaMarker,
  LinkButton,
  SegmentedMeter,
  useWording,
} from "../../../ui";
import type { EntrySection } from "../../daily-entry/EntryPanel";
import { NO_VALUE } from "../day-kpis";
import type { TodayDayProps } from "../today-frame";
import { loggedView, type LoggedRow } from "./atlas-logged";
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
  const words = useWording().messages.today.list;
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
          <span className={styles["empty"]}>{words.notLogged}</span>
          <LinkButton
            label={row.logLabel}
            onClick={() => {
              onOpenSection(row.section);
            }}
          >
            {words.log}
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
  const wording = useWording();
  const words = wording.messages.today;
  const headingId = useId();
  const videos = useVideoLibrary();
  const view = loggedView(
    {
      day,
      today,
      learning,
      gym,
      videos: videos.data?.videos,
    },
    wording,
  );
  return (
    <section className={styles["block"]} aria-labelledby={headingId}>
      <div className={styles["head"]}>
        <h2 id={headingId} className={styles["heading"]}>
          {view.title}
        </h2>
        {view.state !== "loading" && (
          <span className={styles["action"]}>
            <LinkButton
              label={words.logged.editTheDay}
              onClick={() => {
                onOpenSection("drinks");
              }}
            >
              {words.list.edit}
            </LinkButton>
          </span>
        )}
      </div>
      {view.state === "loading" && <p className={styles["note"]}>{NO_VALUE}</p>}
      {view.state === "empty" && (
        <p className={styles["note"]}>
          <span>{words.logged.nothing}</span>
          <LinkButton
            label={words.logged.logTheDay}
            onClick={() => {
              onOpenSection(view.section);
            }}
          >
            {words.list.log}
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
