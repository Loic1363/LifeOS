import {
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
import { Button, PanelSection, SidePanel, TextField } from "../../ui";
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
  type?: "text" | "date";
  hint?: string;
  whole?: boolean;
}

const FIRST_FIELD = "input:not(:disabled)";

function suggestedWhileEmpty(
  text: string,
  suggestion: number,
): { hint?: string } {
  return text.trim() === "" ? { hint: `Suggested: ${String(suggestion)}` } : {};
}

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
      inputMode={type === "date" ? "text" : whole ? "numeric" : "decimal"}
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
  const summaries = goalSummaries(draft);

  return (
    <div ref={form} className={styles["cards"]}>
      {errors.goals !== undefined && (
        <p className={styles["formError"]} role="alert">
          {errors.goals}
        </p>
      )}
      <PanelSection marker="drinks" title="Alcohol" summary={summaries.alcohol}>
        <div className={styles["pair"]}>
          <GoalInput
            {...shared}
            field="weeklyDrinkLimit"
            label="Weekly drink max"
            suffix="drinks"
            {...suggestedWhileEmpty(
              draft.weeklyDrinkLimit,
              WEEKLY_DRINK_LIMIT_DEFAULT,
            )}
            whole
          />
          <GoalInput
            {...shared}
            field="weeklyAlcoholFreeDays"
            label="Alcohol-free days a week"
            suffix="days"
            {...suggestedWhileEmpty(
              draft.weeklyAlcoholFreeDays,
              WEEKLY_ALCOHOL_FREE_DAYS_DEFAULT,
            )}
            whole
          />
        </div>
        <p className={styles["note"]}>
          One drink is one alcoholic serving, whatever its size.
        </p>
      </PanelSection>
      <PanelSection
        marker="activity"
        title="Running"
        summary={summaries.running}
      >
        <div className={styles["single"]}>
          <GoalInput
            {...shared}
            field="weeklyRunningKm"
            label="Weekly running distance"
            suffix="km"
            hint="Used once Garmin data exists"
          />
        </div>
      </PanelSection>
      <PanelSection marker="gym" title="Gym" summary={summaries.gym}>
        <div className={styles["single"]}>
          <GoalInput
            {...shared}
            field="weeklyGymSessions"
            label="Gym sessions a week"
            suffix="sessions"
            {...suggestedWhileEmpty(
              draft.weeklyGymSessions,
              WEEKLY_GYM_SESSIONS_DEFAULT,
            )}
            whole
          />
        </div>
      </PanelSection>
      <PanelSection
        marker="learning"
        title="Learning"
        summary={summaries.learning}
      >
        <div className={styles["pair"]}>
          <GoalInput
            {...shared}
            field="weeklyEnglishEpisodes"
            label="English episodes a week"
            suffix="episodes"
            {...suggestedWhileEmpty(
              draft.weeklyEnglishEpisodes,
              WEEKLY_ENGLISH_EPISODES_DEFAULT,
            )}
            whole
          />
          <GoalInput
            {...shared}
            field="weeklyEnglishHours"
            label="English time a week"
            suffix="h"
            {...(draft.weeklyEnglishHours.trim() === ""
              ? {
                  hint: `Series and videos together. Suggested: ${String(WEEKLY_ENGLISH_HOURS_DEFAULT)}`,
                }
              : { hint: "Series and videos together" })}
          />
          <GoalInput
            {...shared}
            field="weeklyPagesRead"
            label="Pages read a week"
            suffix="pages"
            {...suggestedWhileEmpty(
              draft.weeklyPagesRead,
              WEEKLY_PAGES_READ_DEFAULT,
            )}
            whole
          />
          <GoalInput
            {...shared}
            field="weeklyNewSenses"
            label="New words and meanings a week"
            suffix="meanings"
            {...suggestedWhileEmpty(
              draft.weeklyNewSenses,
              WEEKLY_NEW_SENSES_DEFAULT,
            )}
            whole
          />
        </div>
      </PanelSection>
      <PanelSection marker="social" title="Social" summary={summaries.social}>
        <div className={styles["single"]}>
          <GoalInput
            {...shared}
            field="weeklyOutings"
            label="Outings a week"
            suffix="outings"
            {...suggestedWhileEmpty(
              draft.weeklyOutings,
              WEEKLY_OUTINGS_DEFAULT,
            )}
            whole
          />
        </div>
      </PanelSection>
      <PanelSection marker="body" title="Weight plan" summary={summaries.plan}>
        <div className={styles["pair"]}>
          <GoalInput
            {...shared}
            field="planStartDate"
            label="Start date"
            type="date"
          />
          <GoalInput
            {...shared}
            field="planStartWeightKg"
            label="Start weight"
            suffix="kg"
          />
          <GoalInput
            {...shared}
            field="targetWeightKg"
            label="Target weight"
            suffix="kg"
          />
          <GoalInput
            {...shared}
            field="targetWeightDate"
            label="Target date"
            type="date"
          />
        </div>
        <p className={styles["note"]}>
          The four values draw the corridor between a fast and a slow path.
        </p>
      </PanelSection>
      <PanelSection
        marker="body"
        title="Weekly weight change"
        summary={summaries.weeklyChange}
      >
        <div className={styles["single"]}>
          <GoalInput
            {...shared}
            field="weeklyWeightChangeKg"
            label="Weekly weight change target"
            suffix="kg/week"
            hint="Negative to lose weight"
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
  const done = (): void => {
    entry.flush();
    onClose();
  };

  return (
    <SidePanel
      open={open}
      label="Goals"
      closeLabel="Close the goals panel"
      onClose={onClose}
      header={
        <>
          <h2 className={styles["title"]}>Goals</h2>
          <span className={styles["status"]}>
            <SaveStatusNote entry={entry} indicator="dot" />
          </span>
        </>
      }
      footer={
        <>
          <span className={styles["footnote"]}>Changes save automatically</span>
          <Button variant="primary" onClick={done}>
            Done
          </Button>
        </>
      }
    >
      <GoalsForm entry={entry} />
    </SidePanel>
  );
}
