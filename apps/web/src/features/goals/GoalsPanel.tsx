import {
  BEDTIME_DEFAULT,
  NIGHTLY_SLEEP_MINUTES_DEFAULT,
  WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT,
  WEEKLY_DRINK_LIMIT_DEFAULT,
  WEEKLY_ENGLISH_EPISODES_DEFAULT,
  WEEKLY_ENGLISH_HOURS_DEFAULT,
  WEEKLY_GYM_SESSIONS_DEFAULT,
  WEEKLY_NEW_SENSES_DEFAULT,
  WEEKLY_OUTINGS_DEFAULT,
  WEEKLY_PAGES_READ_DEFAULT,
} from "@lifeos/contracts";
import { useEffect, useRef, type ReactElement } from "react";
import {
  Button,
  PanelSection,
  SidePanel,
  TextField,
  useWording,
} from "../../ui";
import { SaveStatusNote } from "../autosave/SaveStatusNote";
import {
  isGoalText,
  type GoalErrors,
  type GoalField,
  type GoalsDraft,
} from "./goals-draft";
import { goalSummaries } from "./goals-summaries";
import styles from "./goals-panel.module.css";
import type { GoalsEntry } from "./use-goals-entry";

export interface GoalsPanelProps {
  open: boolean;
  entry: GoalsEntry;
  onClose: () => void;
}

interface GoalFieldProps {
  field: GoalField;
  label: string;
  draft: GoalsDraft;
  errors: GoalErrors;
  edit: GoalsEntry["edit"];
  suffix?: string;
  type?: "text" | "date" | "time";
  hint?: string;
  whole?: boolean;
}

const FIRST_FIELD = "input:not(:disabled)";

const MINUTES_PER_HOUR = 60;

function GoalInput({
  field,
  label,
  draft,
  errors,
  edit,
  suffix,
  type = "text",
  hint,
  whole = false,
}: GoalFieldProps): ReactElement {
  const error = errors[field];
  return (
    <TextField
      label={label}
      value={draft[field]}
      type={type}
      scale="roomy"
      inputMode={type === "text" ? (whole ? "numeric" : "decimal") : "text"}
      {...(suffix === undefined ? {} : { suffix })}
      {...(hint === undefined ? {} : { hint })}
      {...(error === undefined ? {} : { error })}
      onChange={(text) => {
        if (isGoalText(field, text)) {
          edit(field, text);
        }
      }}
    />
  );
}

function GoalsForm({ entry }: { entry: GoalsEntry }): ReactElement {
  const wording = useWording();
  const { formats, goals: words } = wording.messages;
  const { nouns } = formats;
  const form = useRef<HTMLDivElement>(null);
  const { draft, errors, edit } = entry;
  const ready = draft !== undefined;

  useEffect(() => {
    if (ready) {
      form.current?.querySelector<HTMLElement>(FIRST_FIELD)?.focus();
    }
  }, [ready]);

  if (draft === undefined) {
    return <div ref={form} />;
  }
  const shared = { draft, errors, edit };
  const summaries = goalSummaries(draft, wording);
  const suggestedWhileEmpty = (
    text: string,
    suggestion: number,
  ): { hint?: string } =>
    text.trim() === "" ? { hint: words.suggested(String(suggestion)) } : {};

  return (
    <div ref={form} className={styles["cards"]}>
      {errors.goals !== undefined && (
        <p className={styles["formError"]} role="alert">
          {errors.goals}
        </p>
      )}
      <PanelSection
        marker="drinks"
        title={words.alcohol}
        summary={summaries.alcohol}
      >
        <div className={styles["pair"]}>
          <GoalInput
            {...shared}
            field="weeklyDrinkLimit"
            label={words.drinkMax}
            suffix={nouns.drink.several}
            {...suggestedWhileEmpty(
              draft.weeklyDrinkLimit,
              WEEKLY_DRINK_LIMIT_DEFAULT,
            )}
            whole
          />
          <GoalInput
            {...shared}
            field="weeklyAlcoholFreeDays"
            label={words.alcoholFreeDays}
            suffix={nouns.day.several}
            {...suggestedWhileEmpty(
              draft.weeklyAlcoholFreeDays,
              WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT,
            )}
            whole
          />
        </div>
        <p className={styles["note"]}>{words.oneDrink}</p>
      </PanelSection>
      <PanelSection
        marker="activity"
        title={words.running}
        summary={summaries.running}
      >
        <div className={styles["single"]}>
          <GoalInput
            {...shared}
            field="weeklyRunningKm"
            label={words.runningDistance}
            suffix="km"
            hint={words.runningHint}
          />
        </div>
      </PanelSection>
      <PanelSection marker="gym" title={words.gym} summary={summaries.gym}>
        <div className={styles["single"]}>
          <GoalInput
            {...shared}
            field="weeklyGymSessions"
            label={words.gymSessions}
            suffix={nouns.session.several}
            {...suggestedWhileEmpty(
              draft.weeklyGymSessions,
              WEEKLY_GYM_SESSIONS_DEFAULT,
            )}
            whole
          />
        </div>
      </PanelSection>
      <PanelSection
        marker="sleep"
        title={words.sleep}
        summary={summaries.sleep}
      >
        <div className={styles["pair"]}>
          <GoalInput
            {...shared}
            field="nightlySleepHours"
            label={words.nightlySleep}
            suffix="h"
            {...suggestedWhileEmpty(
              draft.nightlySleepHours,
              NIGHTLY_SLEEP_MINUTES_DEFAULT / MINUTES_PER_HOUR,
            )}
          />
          <GoalInput
            {...shared}
            field="bedtime"
            label={words.bedtime}
            type="time"
            {...(draft.bedtime === ""
              ? { hint: words.suggested(BEDTIME_DEFAULT) }
              : {})}
          />
        </div>
      </PanelSection>
      <PanelSection
        marker="learning"
        title={words.learning}
        summary={summaries.learning}
      >
        <div className={styles["pair"]}>
          <GoalInput
            {...shared}
            field="weeklyEnglishEpisodes"
            label={words.englishEpisodes}
            suffix={nouns.episode.several}
            {...suggestedWhileEmpty(
              draft.weeklyEnglishEpisodes,
              WEEKLY_ENGLISH_EPISODES_DEFAULT,
            )}
            whole
          />
          <GoalInput
            {...shared}
            field="weeklyEnglishHours"
            label={words.englishTime}
            suffix="h"
            {...(draft.weeklyEnglishHours.trim() === ""
              ? {
                  hint: words.englishSuggested(
                    String(WEEKLY_ENGLISH_HOURS_DEFAULT),
                  ),
                }
              : { hint: words.englishHint })}
          />
          <GoalInput
            {...shared}
            field="weeklyPagesRead"
            label={words.pagesRead}
            suffix={nouns.page.several}
            {...suggestedWhileEmpty(
              draft.weeklyPagesRead,
              WEEKLY_PAGES_READ_DEFAULT,
            )}
            whole
          />
          <GoalInput
            {...shared}
            field="weeklyNewSenses"
            label={words.newMeanings}
            suffix={nouns.meaning.several}
            {...suggestedWhileEmpty(
              draft.weeklyNewSenses,
              WEEKLY_NEW_SENSES_DEFAULT,
            )}
            whole
          />
        </div>
      </PanelSection>
      <PanelSection
        marker="social"
        title={words.social}
        summary={summaries.social}
      >
        <div className={styles["single"]}>
          <GoalInput
            {...shared}
            field="weeklyOutings"
            label={words.outings}
            suffix={nouns.outing.several}
            {...suggestedWhileEmpty(
              draft.weeklyOutings,
              WEEKLY_OUTINGS_DEFAULT,
            )}
            whole
          />
        </div>
      </PanelSection>
      <PanelSection
        marker="body"
        title={words.weightPlan}
        summary={summaries.plan}
      >
        <div className={styles["pair"]}>
          <GoalInput
            {...shared}
            field="planStartDate"
            label={words.startDate}
            type="date"
          />
          <GoalInput
            {...shared}
            field="planStartWeightKg"
            label={words.startWeight}
            suffix="kg"
          />
          <GoalInput
            {...shared}
            field="targetWeightKg"
            label={words.targetWeight}
            suffix="kg"
          />
          <GoalInput
            {...shared}
            field="targetWeightDate"
            label={words.targetDate}
            type="date"
          />
        </div>
        <p className={styles["note"]}>{words.planNote}</p>
      </PanelSection>
      <PanelSection
        marker="body"
        title={words.weeklyWeightChange}
        summary={summaries.weeklyChange}
      >
        <div className={styles["single"]}>
          <GoalInput
            {...shared}
            field="weeklyWeightChangeKg"
            label={words.weightChangeTarget}
            suffix={words.kilogramsPerWeek}
            hint={words.weightChangeHint}
          />
        </div>
      </PanelSection>
    </div>
  );
}

export function GoalsPanel({
  open,
  entry,
  onClose,
}: GoalsPanelProps): ReactElement {
  const { common, goals: words } = useWording().messages;
  const done = (): void => {
    entry.flush();
    onClose();
  };

  return (
    <SidePanel
      open={open}
      label={words.title}
      closeLabel={words.closePanel}
      onClose={onClose}
      header={
        <>
          <h2 className={styles["title"]}>{words.title}</h2>
          <span className={styles["status"]}>
            <SaveStatusNote entry={entry} indicator="dot" />
          </span>
        </>
      }
      footer={
        <>
          <span className={styles["footnote"]}>
            {common.changesSaveAutomatically}
          </span>
          <Button variant="primary" onClick={done}>
            {common.done}
          </Button>
        </>
      }
    >
      <GoalsForm entry={entry} />
    </SidePanel>
  );
}
