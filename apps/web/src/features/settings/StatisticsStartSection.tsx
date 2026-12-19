import type {
  CalendarDateText,
  StatisticsStartResponse,
} from "@lifeos/contracts";
import { useState, type ReactElement } from "react";
import { useSaveStatisticsStart, useStatisticsStart } from "../../data";
import { Button, DateField, useWording } from "../../ui";
import { SettingsSection } from "./SettingsSection";
import styles from "./settings.module.css";
import {
  EARLIEST_START,
  isStartInRange,
  latestStartAt,
  startExplanation,
} from "./statistics-start-view";

function StartForm({
  start,
}: {
  start: StatisticsStartResponse;
}): ReactElement {
  const wording = useWording();
  const words = wording.messages.settings.statistics;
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
          {words.countFrom}
        </span>
        <DateField
          label={words.countFrom}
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
          {wording.messages.common.save}
        </Button>
        {start.chosen !== null && (
          <Button
            disabled={busy}
            onClick={() => {
              store(null);
            }}
          >
            {words.useFirstDay}
          </Button>
        )}
      </div>
      <p className={styles["note"]}>
        {startExplanation(start, wording)} {words.earlierHint}
      </p>
      {!inRange && (
        <p className={styles["error"]} role="alert">
          {words.futureDate}
        </p>
      )}
      {failed && (
        <p className={styles["error"]} role="alert">
          {words.notSaved}
        </p>
      )}
    </div>
  );
}

export function StatisticsStartSection(): ReactElement {
  const { common, settings } = useWording().messages;
  const start = useStatisticsStart();
  return (
    <SettingsSection
      title={settings.statistics.title}
      description={settings.statistics.description}
    >
      {start.data === undefined ? (
        <p className={styles["note"]}>
          {start.isError ? common.serverSilent : common.loading}
        </p>
      ) : (
        <StartForm start={start.data} />
      )}
    </SettingsSection>
  );
}
