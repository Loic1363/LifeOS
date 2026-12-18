import {
  STATISTICS_AFTERMATH_MOST_OUTCOMES,
  STATISTICS_AREA_OF_SERIES,
  type StatisticsAftermathRow,
  type StatisticsHabit,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import { AddCircleIcon } from "@solar-icons/react/linear/add-circle";
import { CloseCircleIcon } from "@solar-icons/react/linear/close-circle";
import type { CSSProperties, ReactElement } from "react";
import { useStatisticsAftermath } from "../../data";
import { AreaMarker, Icon, IconButton, PillMenu } from "../../ui";
import type { InsightsTabNavigation } from "./InsightsFrame";
import {
  HABIT_LABELS,
  TRIGGER_CHOICES,
  outcomeChoices,
} from "./reading-choices";
import { ReadingFrame } from "./ReadingFrame";
import styles from "./readings.module.css";
import {
  ADD_OUTCOME,
  ADJUSTED_DIFFERENCE_NOTE,
  ADJUSTED_INTERVAL_NOTE,
  AFTERMATH_NOTE,
  AFTERMATH_QUESTION,
  AFTERMATH_TITLE,
  DAY_COLUMNS,
  aftermathCells,
  baselineText,
  measuredTogetherText,
  triggerDaysText,
  type AftermathCellView,
} from "./readings-view";
import { SERIES_LABELS } from "./series-catalogue";

export interface AftermathPageProps extends InsightsTabNavigation {
  trigger: StatisticsHabit;
  outcomes: readonly StatisticsSeriesKey[];
  onTrigger: (trigger: StatisticsHabit) => void;
  onOutcomes: (outcomes: readonly StatisticsSeriesKey[]) => void;
}

function EffectCell({ cell }: { cell: AftermathCellView }): ReactElement {
  return (
    <div
      role="cell"
      className={styles["effect"]}
      data-clear={cell.clear}
      style={{ "--effect-strength": String(cell.strength) } as CSSProperties}
    >
      <span className={styles["effectMoment"]}>{cell.moment}</span>
      <span className={styles["figure"]}>{cell.text}</span>
      {cell.detail !== null && (
        <span className={styles["detail"]}>{cell.detail}</span>
      )}
      <span className={styles["detail"]}>{cell.days}</span>
    </div>
  );
}

function RowCells({
  row,
  trigger,
}: {
  row: StatisticsAftermathRow | undefined;
  trigger: StatisticsHabit;
}): ReactElement {
  if (row === undefined) {
    return (
      <>
        {DAY_COLUMNS.map((column) => (
          <span key={column} className={styles["waitingEffect"]} />
        ))}
      </>
    );
  }
  if (row.measuredTogether) {
    return (
      <p role="cell" className={styles["together"]}>
        {measuredTogetherText(HABIT_LABELS[trigger])}
      </p>
    );
  }
  return (
    <>
      {aftermathCells(row).map((cell) => (
        <EffectCell key={cell.key} cell={cell} />
      ))}
    </>
  );
}

export function AftermathPage({
  asked,
  onTab,
  trigger,
  outcomes,
  onTrigger,
  onOutcomes,
}: AftermathPageProps): ReactElement {
  const query = useStatisticsAftermath(trigger, outcomes);
  return (
    <ReadingFrame
      tab="aftermath"
      query={query}
      asked={asked}
      onTab={onTab}
      question={AFTERMATH_QUESTION}
      picker={
        <PillMenu
          label="Trigger"
          value={trigger}
          options={TRIGGER_CHOICES}
          onChange={onTrigger}
        />
      }
      sentenceLength="long"
      sentenceOf={({ sentence }) => sentence}
      notes={(answer) => [
        answer === undefined ? null : triggerDaysText(answer.triggerDays),
        AFTERMATH_NOTE,
        ADJUSTED_DIFFERENCE_NOTE,
        ADJUSTED_INTERVAL_NOTE,
      ]}
    >
      {(answer) => (
        <>
          <div
            role="table"
            aria-label={AFTERMATH_TITLE}
            className={styles["effects"]}
          >
            <div role="row" className={styles["effectHeadings"]}>
              <span role="columnheader">Outcome</span>
              {DAY_COLUMNS.map((column) => (
                <span key={column} role="columnheader">
                  {column}
                </span>
              ))}
            </div>
            {outcomes.map((outcome) => {
              const row = answer?.rows.find((each) => each.outcome === outcome);
              return (
                <div
                  key={outcome}
                  role="row"
                  className={styles["effectRow"]}
                  data-area={STATISTICS_AREA_OF_SERIES[outcome]}
                  data-night={STATISTICS_AREA_OF_SERIES[outcome] === "sleep"}
                >
                  <div role="rowheader" className={styles["outcome"]}>
                    <div className={styles["outcomePicker"]}>
                      <PillMenu
                        label="Outcome"
                        value={outcome}
                        options={outcomeChoices(outcomes, outcome)}
                        icon={
                          <AreaMarker
                            area={STATISTICS_AREA_OF_SERIES[outcome]}
                          />
                        }
                        onChange={(chosen) => {
                          onOutcomes(
                            outcomes.map((each) =>
                              each === outcome ? chosen : each,
                            ),
                          );
                        }}
                      />
                      {outcomes.length > 1 && (
                        <IconButton
                          icon={<Icon glyph={CloseCircleIcon} />}
                          label={`Remove ${SERIES_LABELS[outcome]}`}
                          onClick={() => {
                            onOutcomes(
                              outcomes.filter((each) => each !== outcome),
                            );
                          }}
                        />
                      )}
                    </div>
                    <span className={styles["detail"]}>
                      {row === undefined || row.measuredTogether
                        ? ""
                        : baselineText(row)}
                    </span>
                  </div>
                  <RowCells row={row} trigger={trigger} />
                </div>
              );
            })}
          </div>
          {outcomes.length < STATISTICS_AFTERMATH_MOST_OUTCOMES && (
            <div>
              <PillMenu<string>
                label="Grid"
                value={ADD_OUTCOME}
                options={outcomeChoices(outcomes, null)}
                icon={<Icon glyph={AddCircleIcon} />}
                onChange={(name) => {
                  const added = outcomeChoices(outcomes, null).find(
                    ({ value }) => value === name,
                  );
                  if (added !== undefined) {
                    onOutcomes([...outcomes, added.value]);
                  }
                }}
              />
            </div>
          )}
        </>
      )}
    </ReadingFrame>
  );
}
