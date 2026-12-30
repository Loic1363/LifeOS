import {
  STATISTICS_AFTERMATH_MOST_OUTCOMES,
  type StatisticsSeriesKey,
} from "@lifeos/contracts";
import { AddCircleIcon } from "@solar-icons/react/linear/add-circle";
import { CloseCircleIcon } from "@solar-icons/react/linear/close-circle";
import type { CSSProperties, ReactElement } from "react";
import { useStatisticsAftermath } from "../../../data";
import {
  AftermathBars,
  ChoicePills,
  Icon,
  IconButton,
  PillMenu,
  SeriesDot,
  useWording,
  type StudioSpan,
} from "../../../ui";
import {
  INSIGHTS_OUTCOMES_PARAMETER,
  INSIGHTS_TRIGGER_PARAMETER,
} from "../insights-tabs";
import {
  outcomeChoices,
  outcomesOf,
  triggerChoices,
  triggerOf,
} from "../reading-choices";
import { seriesLabel } from "../series-catalogue";
import type { InsightsAddress } from "../styled-insights";
import { aftermathColumns, type AftermathColumn } from "./readings-studio-view";
import { seriesColorOf } from "./series-colors";
import styles from "./reading-tabs.module.css";
import { StudioReading } from "./StudioReading";

export interface AftermathTabProps {
  address: InsightsAddress;
  span: StudioSpan;
}

function Column({
  column,
  outcome,
  outcomes,
  order,
  onOutcomes,
}: {
  column: AftermathColumn | null;
  outcome: StatisticsSeriesKey;
  outcomes: readonly StatisticsSeriesKey[];
  order: number;
  onOutcomes: (outcomes: readonly StatisticsSeriesKey[]) => void;
}): ReactElement {
  const wording = useWording();
  const statistics = wording.messages.statistics;
  const label = seriesLabel(outcome, wording);
  return (
    <section
      className={styles["column"]}
      aria-label={label}
      style={{ "--order": String(order) } as CSSProperties}
    >
      <div className={styles["columnHead"]}>
        <PillMenu
          label={statistics.aftermath.outcome}
          value={outcome}
          options={outcomeChoices(outcomes, outcome, wording)}
          icon={<SeriesDot color={seriesColorOf(outcome)} />}
          onChange={(chosen) => {
            onOutcomes(
              outcomes.map((each) => (each === outcome ? chosen : each)),
            );
          }}
        />
        {outcomes.length > 1 && (
          <IconButton
            icon={<Icon glyph={CloseCircleIcon} />}
            label={statistics.overview.remove(label)}
            onClick={() => {
              onOutcomes(outcomes.filter((each) => each !== outcome));
            }}
          />
        )}
      </div>
      {column !== null && <p className={styles["quiet"]}>{column.baseline}</p>}
      {column !== null && !column.together && (
        <>
          <AftermathBars
            label={label}
            color={column.color}
            bars={column.bars}
            reach={column.reach}
            order={order}
          />
          <p className={styles["quiet"]}>{column.clearUntil}</p>
        </>
      )}
    </section>
  );
}

export function AftermathTab({
  address,
  span,
}: AftermathTabProps): ReactElement {
  const wording = useWording();
  const words = wording.messages.studioInsights.aftermath;
  const statistics = wording.messages.statistics;
  const trigger = triggerOf(address.read(INSIGHTS_TRIGGER_PARAMETER));
  const outcomes = outcomesOf(address.read(INSIGHTS_OUTCOMES_PARAMETER));
  const query = useStatisticsAftermath(trigger, outcomes, wording.language);
  const choose = (chosen: readonly StatisticsSeriesKey[]): void => {
    address.change(INSIGHTS_OUTCOMES_PARAMETER, chosen.join(","));
  };
  return (
    <StudioReading
      query={query}
      head={
        <>
          <p className={styles["question"]}>{words.after}</p>
          <ChoicePills
            label={statistics.aftermath.trigger}
            choices={triggerChoices(wording)}
            chosen={trigger}
            onChoose={(chosen) => {
              address.change(INSIGHTS_TRIGGER_PARAMETER, chosen);
            }}
          />
        </>
      }
      notes={(answer) => [
        answer === undefined
          ? null
          : statistics.aftermath.triggerDays(answer.triggerDays),
        statistics.aftermath.note,
        statistics.readings.adjustedDifferenceNote,
        statistics.readings.adjustedIntervalNote,
      ]}
    >
      {(answer) => {
        const columns = aftermathColumns(answer, outcomes, wording);
        return (
          <>
            <div
              className={styles["columns"]}
              role="group"
              aria-label={statistics.aftermath.title}
              data-span={
                span === "phone" || span === "single" ? "narrow" : "wide"
              }
              style={{ "--count": String(outcomes.length) } as CSSProperties}
            >
              {outcomes.map((outcome, order) => {
                const column = columns[order];
                return (
                  <Column
                    key={outcome}
                    column={column ?? null}
                    outcome={outcome}
                    outcomes={outcomes}
                    order={order}
                    onOutcomes={choose}
                  />
                );
              })}
            </div>
            {outcomes.length < STATISTICS_AFTERMATH_MOST_OUTCOMES && (
              <div className={styles["adding"]}>
                <PillMenu<string>
                  label={statistics.aftermath.grid}
                  value={statistics.aftermath.addOutcome}
                  options={outcomeChoices(outcomes, null, wording)}
                  icon={<Icon glyph={AddCircleIcon} />}
                  onChange={(name) => {
                    const added = outcomeChoices(outcomes, null, wording).find(
                      ({ value }) => value === name,
                    );
                    if (added !== undefined) {
                      choose([...outcomes, added.value]);
                    }
                  }}
                />
              </div>
            )}
          </>
        );
      }}
    </StudioReading>
  );
}
