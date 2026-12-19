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
import { AreaMarker, Icon, IconButton, PillMenu, useWording } from "../../ui";
import type { InsightsTabNavigation } from "./InsightsFrame";
import { outcomeChoices, triggerChoices } from "./reading-choices";
import { ReadingFrame } from "./ReadingFrame";
import styles from "./readings.module.css";
import {
  aftermathCells,
  baselineText,
  type AftermathCellView,
} from "./readings-view";
import { seriesLabel } from "./series-catalogue";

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
  const wording = useWording();
  const words = wording.messages.statistics;
  if (row === undefined) {
    return (
      <>
        {words.aftermath.dayColumns.map((column) => (
          <span key={column} className={styles["waitingEffect"]} />
        ))}
      </>
    );
  }
  if (row.measuredTogether) {
    return (
      <p role="cell" className={styles["together"]}>
        {words.aftermath.measuredTogether(words.habits[trigger])}
      </p>
    );
  }
  return (
    <>
      {aftermathCells(row, wording).map((cell) => (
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
  const wording = useWording();
  const words = wording.messages.statistics;
  const query = useStatisticsAftermath(trigger, outcomes, wording.language);
  return (
    <ReadingFrame
      tab="aftermath"
      query={query}
      asked={asked}
      onTab={onTab}
      question={words.aftermath.question}
      picker={
        <PillMenu
          label={words.aftermath.trigger}
          value={trigger}
          options={triggerChoices(wording)}
          onChange={onTrigger}
        />
      }
      sentenceLength="long"
      sentenceOf={({ sentence }) => sentence}
      notes={(answer) => [
        answer === undefined
          ? null
          : words.aftermath.triggerDays(answer.triggerDays),
        words.aftermath.note,
        words.readings.adjustedDifferenceNote,
        words.readings.adjustedIntervalNote,
      ]}
    >
      {(answer) => (
        <>
          <div
            role="table"
            aria-label={words.aftermath.title}
            className={styles["effects"]}
          >
            <div role="row" className={styles["effectHeadings"]}>
              <span role="columnheader">{words.aftermath.outcome}</span>
              {words.aftermath.dayColumns.map((column) => (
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
                        label={words.aftermath.outcome}
                        value={outcome}
                        options={outcomeChoices(outcomes, outcome, wording)}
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
                          label={words.overview.remove(
                            seriesLabel(outcome, wording),
                          )}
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
                        : baselineText(row, wording)}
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
                label={words.aftermath.grid}
                value={words.aftermath.addOutcome}
                options={outcomeChoices(outcomes, null, wording)}
                icon={<Icon glyph={AddCircleIcon} />}
                onChange={(name) => {
                  const added = outcomeChoices(outcomes, null, wording).find(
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
