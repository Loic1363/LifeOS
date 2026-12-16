import type {
  CalendarDateText,
  StatisticsStartResponse,
} from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { useSaveStatisticsStart, useStatisticsStart } from "../../data";
import { Button, DateField } from "../../ui";
import { SettingsSection } from "./SettingsSection";
import styles from "./settings.module.css";
import {
  EARLIER_DATE_HINT,
  EARLIEST_START,
  FUTURE_DATE,
  SAVE_START,
  START_LABEL,
  START_NOT_SAVED,
  STATISTICS_DESCRIPTION,
  STATISTICS_TITLE,
  USE_FIRST_DAY,
  isStartInRange,
  latestStartAt,
  startExplanation,
} from "./statistics-start-view";

const LOADING = "Loading…";
const UNAVAILABLE = "The server did not answer. Try again later.";

function StartForm({
  start,
}: {
  start: StatisticsStartResponse;
}): ReactElement {
  const save = useSaveStatisticsStart();
  const [draft, setDraft] = useState<CalendarDateText | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const today = latestStartAt(new Date());
  const shown = draft ?? start.from;
  const inRange = isStartInRange(shown, today);

  const store = (date: CalendarDateText | null): void => {
    setBusy(true);
    setFailed(false);
    save(date)
      .then(() => {
        setDraft(null);
      })
      .catch((error: unknown) => {
        console.warn("The start of the statistics could not be saved", error);
        setFailed(true);
      })
      .finally(() => {
        setBusy(false);
      });
  };

  return (
    <div className={styles["start"]}>
      <div className={styles["startControls"]}>
        <span className={styles["startLabel"]} aria-hidden="true">
          {START_LABEL}
        </span>
        <DateField
          label={START_LABEL}
          value={shown}
          min={EARLIEST_START}
          max={today}
          onChange={(date) => {
            setDraft(date);
            setFailed(false);
          }}
        />
        <Button
          variant="primary"
          disabled={busy || !inRange || shown === start.from}
          onClick={() => {
            store(shown);
          }}
        >
          {SAVE_START}
        </Button>
        {start.chosen !== null && (
          <Button
            disabled={busy}
            onClick={() => {
              store(null);
            }}
          >
            {USE_FIRST_DAY}
          </Button>
        )}
      </div>
      <p className={styles["note"]}>
        {startExplanation(start)} {EARLIER_DATE_HINT}
      </p>
      {!inRange && (
        <p className={styles["error"]} role="alert">
          {FUTURE_DATE}
        </p>
      )}
      {failed && (
        <p className={styles["error"]} role="alert">
          {START_NOT_SAVED}
        </p>
      )}
    </div>
  );
}

export function StatisticsStartSection(): ReactElement {
  const start = useStatisticsStart();
  return (
    <SettingsSection
      title={STATISTICS_TITLE}
      description={STATISTICS_DESCRIPTION}
    >
      {start.data === undefined ? (
        <p className={styles["note"]}>
          {start.isError ? UNAVAILABLE : LOADING}
        </p>
      ) : (
        <StartForm start={start.data} />
      )}
    </SettingsSection>
  );
}
