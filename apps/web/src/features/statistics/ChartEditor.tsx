import {
  STATISTICS_CHART_TITLE_MAX_LENGTH,
  type StatisticsChartType,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import { useId, useState, type ReactElement } from "react";
import {
  AreaMarker,
  Button,
  Checkbox,
  Dialog,
  SegmentedControl,
  TextField,
  type BoardSpan,
} from "../../ui";
import { draftProblem, type ChartDraft } from "./chart-draft";
import { TYPE_HINTS, TYPE_OPTIONS, misfitReason } from "./chart-rules-view";
import styles from "./chart-editor.module.css";
import {
  SINCE_START,
  askedPeriodOf,
  periodOptions,
  type AnsweredPeriod,
} from "./insights-period";
import { SAVE_FAILED } from "./my-charts-view";
import { SERIES_GROUPS, type CatalogueSeries } from "./series-catalogue";
import { toggledSeries } from "./series-selection";

export interface ChartEditorProps {
  title: string;
  initial: ChartDraft;
  period: AnsweredPeriod | undefined;
  span: BoardSpan;
  onSave: (draft: ChartDraft) => Promise<void>;
  onClose: () => void;
}

interface SeriesChoiceProps {
  entry: CatalogueSeries;
  type: StatisticsChartType;
  chosen: readonly StatisticsSeriesKey[];
  onToggle: (key: StatisticsSeriesKey) => void;
}

function SeriesChoice({
  entry: { key, label },
  type,
  chosen,
  onToggle,
}: SeriesChoiceProps): ReactElement {
  const reasonId = useId();
  const checked = chosen.includes(key);
  const reason = misfitReason(type, key, chosen);
  return (
    <label
      className={styles["choice"]}
      data-misfit={reason !== null}
      data-checked={checked}
    >
      <Checkbox
        label={label}
        checked={checked}
        disabled={reason !== null && !checked}
        {...(reason === null ? {} : { describedBy: reasonId })}
        onChange={() => {
          onToggle(key);
        }}
      />
      <span className={styles["choiceText"]}>
        {label}
        {reason !== null && (
          <span id={reasonId} className={styles["reason"]}>
            {reason}
          </span>
        )}
      </span>
    </label>
  );
}

export function ChartEditor({
  title,
  initial,
  period,
  span,
  onSave,
  onClose,
}: ChartEditorProps): ReactElement {
  const typeId = useId();
  const seriesId = useId();
  const periodId = useId();
  const [draft, setDraft] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const problem = draftProblem(draft);
  const change = (changes: Partial<ChartDraft>): void => {
    setDraft((current) => ({ ...current, ...changes }));
    setFailed(false);
  };
  const save = (): void => {
    setBusy(true);
    setFailed(false);
    onSave({ ...draft, title: draft.title.trim() }).catch((error: unknown) => {
      console.warn("The chart could not be saved", error);
      setFailed(true);
      setBusy(false);
    });
  };
  return (
    <Dialog
      title={title}
      overline="My charts"
      onClose={onClose}
      footer={
        <>
          <p
            className={styles["status"]}
            data-failed={failed}
            role={failed ? "alert" : "status"}
          >
            {failed ? SAVE_FAILED : problem}
          </p>
          <Button disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={busy || problem !== null}
            onClick={save}
          >
            Save
          </Button>
        </>
      }
    >
      <TextField
        label="Title"
        value={draft.title}
        maxLength={STATISTICS_CHART_TITLE_MAX_LENGTH}
        autoFocus
        onChange={(text) => {
          change({ title: text });
        }}
      />
      <section className={styles["field"]} aria-labelledby={typeId}>
        <h3 id={typeId} className={styles["label"]}>
          Type
        </h3>
        <SegmentedControl
          label="Type"
          options={TYPE_OPTIONS}
          value={draft.type}
          stretch
          onChange={(type) => {
            change({ type });
          }}
        />
        <p className={styles["hint"]}>{TYPE_HINTS[draft.type]}</p>
      </section>
      <section className={styles["field"]} aria-labelledby={seriesId}>
        <h3 id={seriesId} className={styles["label"]}>
          Series
        </h3>
        <div className={styles["groups"]} data-span={span}>
          {SERIES_GROUPS.map((group) => (
            <div
              key={group.area}
              className={styles["group"]}
              role="group"
              aria-label={group.label}
            >
              <span className={styles["groupTitle"]}>
                <AreaMarker area={group.area} />
                {group.label}
              </span>
              {group.series.map((entry) => (
                <SeriesChoice
                  key={entry.key}
                  entry={entry}
                  type={draft.type}
                  chosen={draft.series}
                  onToggle={(key) => {
                    change({ series: [...toggledSeries(draft.series, key)] });
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </section>
      <section className={styles["field"]} aria-labelledby={periodId}>
        <h3 id={periodId} className={styles["label"]}>
          Period
        </h3>
        <SegmentedControl
          label="Period"
          options={periodOptions(period, span)}
          value={draft.days === null ? SINCE_START : String(draft.days)}
          stretch
          onChange={(chosen) => {
            change({ days: askedPeriodOf(chosen) });
          }}
        />
      </section>
    </Dialog>
  );
}
