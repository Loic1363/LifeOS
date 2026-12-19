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
  useWording,
} from "../../ui";
import { draftProblem, type ChartDraft } from "./chart-draft";
import { misfitReason, typeOptions } from "./chart-rules-view";
import styles from "./chart-editor.module.css";
import {
  SINCE_START,
  askedPeriodOf,
  periodOptions,
  type AnsweredPeriod,
} from "./insights-period";
import { seriesGroups, type CatalogueSeries } from "./series-catalogue";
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
  const wording = useWording();
  const reasonId = useId();
  const checked = chosen.includes(key);
  const reason = misfitReason(type, key, chosen, wording);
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
  const wording = useWording();
  const { messages } = wording;
  const words = messages.statistics.editor;
  const typeId = useId();
  const seriesId = useId();
  const periodId = useId();
  const [draft, setDraft] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const problem = draftProblem(draft, wording);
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
      overline={messages.statistics.myCharts.title}
      onClose={onClose}
      footer={
        <>
          <p
            className={styles["status"]}
            data-failed={failed}
            role={failed ? "alert" : "status"}
          >
            {failed ? messages.statistics.myCharts.saveFailed : problem}
          </p>
          <Button disabled={busy} onClick={onClose}>
            {messages.common.cancel}
          </Button>
          <Button
            variant="primary"
            disabled={busy || problem !== null}
            onClick={save}
          >
            {messages.common.save}
          </Button>
        </>
      }
    >
      <TextField
        label={words.chartTitle}
        value={draft.title}
        maxLength={STATISTICS_CHART_TITLE_MAX_LENGTH}
        autoFocus
        onChange={(text) => {
          change({ title: text });
        }}
      />
      <section className={styles["field"]} aria-labelledby={typeId}>
        <h3 id={typeId} className={styles["label"]}>
          {words.type}
        </h3>
        <SegmentedControl
          label={words.type}
          options={typeOptions(wording)}
          value={draft.type}
          stretch
          onChange={(type) => {
            change({ type });
          }}
        />
        <p className={styles["hint"]}>{words.hints[draft.type]}</p>
      </section>
      <section className={styles["field"]} aria-labelledby={seriesId}>
        <h3 id={seriesId} className={styles["label"]}>
          {words.series}
        </h3>
        <div className={styles["groups"]} data-span={span}>
          {seriesGroups(wording).map((group) => (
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
          {messages.statistics.period.label}
        </h3>
        <SegmentedControl
          label={messages.statistics.period.label}
          options={periodOptions(period, span, wording)}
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
