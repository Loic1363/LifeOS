import type { ReactElement } from "react";
import { PLAN_STATE_LABELS } from "../../style";
import { EmptySurface, MARKED_STATES, StateMark, StateMarks } from "../../ui";
import { OccurrenceActionButtons } from "../plans/OccurrenceActions";
import { PlanSheet } from "../plans/PlanSheet";
import { PlanStatisticsFigures } from "../plans/PlanStatistics";
import {
  PLANS_TODAY,
  gymPlan,
  longRunPlan,
  plan,
  planStatistics,
  readingGoalPlan,
  sheetsPlan,
  stretchingPlan,
  timesA,
  vacuumPlan,
} from "../plans/plan-samples";
import { NO_PLAN_YET, planGroups } from "../plans/plan-view";
import { NOTHING_SETTLED } from "../plans/statistics-view";
import { GuideGroup, GuideSection } from "./guide-layout";
import styles from "./style-guide.module.css";

const ignore = (): void => undefined;
const saved = (): Promise<void> => Promise.resolve();

const PAUSED_PLAN = plan({
  id: 8,
  name: "Clean",
  rhythm: timesA(1, "week", 2),
  status: "paused",
  pausedOn: "2026-11-10",
  next: null,
  streak: { current: 0, best: 3 },
});

const SAMPLE_PLANS = [
  vacuumPlan(),
  sheetsPlan(),
  PAUSED_PLAN,
  stretchingPlan(),
  gymPlan(),
  longRunPlan(),
  readingGoalPlan(),
];

export function PlansSection(): ReactElement {
  return (
    <GuideSection
      title="Routines"
      description="What is done again and again: on fixed days, or a number of times in a week, several weeks or a month. A state always has a mark of its own, never a color alone; home tasks take the neutral home color, the other routines the color of their area."
    >
      <GuideGroup label="StateMark · planned, done, declined, postponed, missed · medium and small">
        <ul className={styles["row"]}>
          {MARKED_STATES.map((state) => (
            <li key={state} className={styles["row"]}>
              <StateMark state={state} label={PLAN_STATE_LABELS[state]} />
              <StateMark state={state} size="sm" />
              <span>{PLAN_STATE_LABELS[state]}</span>
            </li>
          ))}
        </ul>
      </GuideGroup>
      <GuideGroup label="StateMarks · the last occurrences of a routine, oldest first">
        <StateMarks
          label="Last occurrences"
          items={MARKED_STATES.filter((state) => state !== "planned").map(
            (state) => ({
              key: state,
              state,
              label: PLAN_STATE_LABELS[state],
            }),
          )}
        />
      </GuideGroup>
      <GuideGroup label="Routine sheet · grouped by category, the sentence of the routine, its next occurrence or the progress of its period, streak and last occurrences, actions">
        <PlanSheet
          groups={planGroups(SAMPLE_PLANS, PLANS_TODAY)}
          onEdit={ignore}
          actionsOf={(occurrence) => (
            <OccurrenceActionButtons
              occurrence={occurrence}
              today={PLANS_TODAY}
              onAct={saved}
              onStartRoutine={ignore}
            />
          )}
        />
      </GuideGroup>
      <GuideGroup label="No routine yet, and statistics with nothing settled">
        <div className={styles["stack"]}>
          <EmptySurface message={NO_PLAN_YET} size="lg" />
          <EmptySurface message={NOTHING_SETTLED} size="lg" />
        </div>
      </GuideGroup>
      <GuideGroup label="Statistics · rates, occurrences per week, kept by weekday, periods, per routine">
        <div className={styles["stack"]}>
          <PlanStatisticsFigures statistics={planStatistics()} />
        </div>
      </GuideGroup>
    </GuideSection>
  );
}
