import type { PlanOccurrence } from "@lifeos/contracts";
import type { ReactElement } from "react";
import { PLAN_STATE_LABELS } from "../../style";
import {
  EmptySurface,
  MARKED_STATES,
  PlanTile,
  StateMark,
  StateMarks,
} from "../../ui";
import { OccurrenceActionButtons } from "../plans/OccurrenceActions";
import { PlanSheet } from "../plans/PlanSheet";
import { PlanStatisticsFigures } from "../plans/PlanStatistics";
import {
  PLANS_TODAY,
  gymPlan,
  longRunPlan,
  overdueSheetsPlan,
  plan,
  planOccurrence,
  planStatistics,
  readingGoalPlan,
  vacuumPlan,
} from "../plans/plan-samples";
import { NO_PLAN_YET, planGroups } from "../plans/plan-view";
import {
  stateLabelOf,
  tileDetailOf,
  tileValueOf,
  toneOf,
} from "../plans/occurrence-view";
import { NOTHING_SETTLED } from "../plans/statistics-view";
import { GuideGroup, GuideSection } from "./guide-layout";
import styles from "./style-guide.module.css";

const ignore = (): void => undefined;
const saved = (): Promise<void> => Promise.resolve();

const PAUSED_PLAN = plan({
  id: 7,
  name: "Clean",
  rhythm: { kind: "interval", every: 14, unit: "days", toleranceDays: 3 },
  status: "paused",
  pausedOn: "2026-11-10",
  next: null,
  streak: { current: 0, best: 3 },
});

const SAMPLE_PLANS = [
  vacuumPlan(),
  overdueSheetsPlan(),
  PAUSED_PLAN,
  gymPlan(),
  longRunPlan(),
  readingGoalPlan(),
];

const TILE_SAMPLES: readonly PlanOccurrence[] = [
  planOccurrence({
    windowEnd: "2026-11-20",
    postponeWithin: { from: PLANS_TODAY, to: "2026-11-20" },
  }),
  overdueSheetsPlan().next ?? planOccurrence(),
  planOccurrence({
    planId: 3,
    category: "gym",
    title: "Home routine",
    startTime: "18:30",
    endTime: "19:30",
    routineId: 4,
  }),
  planOccurrence({
    planId: 4,
    category: "running",
    title: "Long run",
    targetKm: 8,
    state: "done",
    doneOn: PLANS_TODAY,
    resolvedBy: "automatic",
    actions: ["miss"],
  }),
  planOccurrence({
    planId: 8,
    title: "Tidy the room",
    state: "declined",
    resolvedBy: "manual",
    actions: ["reset"],
  }),
  planOccurrence({
    planId: 9,
    title: "Clean",
    dueOn: "2026-11-16",
    plannedOn: PLANS_TODAY,
    state: "postponed",
    postponedFrom: "2026-11-16",
    resolvedBy: "manual",
  }),
  planOccurrence({
    planId: 10,
    title: "Water the plants",
    state: "missed",
    resolvedBy: "automatic",
    actions: ["done"],
  }),
  readingGoalPlan().current ?? planOccurrence(),
];

export function PlansSection(): ReactElement {
  return (
    <GuideSection
      title="Plans"
      description="Recurring commitments and period goals. A state always has a mark of its own, never a colour alone; home tasks take the neutral home colour, the other plans the colour of their area."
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
      <GuideGroup label="StateMarks · the last occurrences of a plan, oldest first">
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
      <GuideGroup label="PlanTile · due today, overdue, timed with a routine to start, done, declined, postponed, missed, period goal">
        <div className={styles["cardGrid"]}>
          {TILE_SAMPLES.map((occurrence) => (
            <PlanTile
              key={`${String(occurrence.planId)}@${occurrence.dueOn}`}
              tone={toneOf(occurrence)}
              title={occurrence.title}
              value={tileValueOf(occurrence, PLANS_TODAY)}
              {...(tileDetailOf(occurrence) === undefined
                ? {}
                : { detail: tileDetailOf(occurrence) ?? "" })}
              state={occurrence.state}
              stateLabel={stateLabelOf(occurrence)}
              flagged={
                occurrence.overdueSince !== null ||
                occurrence.state === "missed"
              }
              actions={
                <OccurrenceActionButtons
                  occurrence={occurrence}
                  today={PLANS_TODAY}
                  onAct={saved}
                  onStartRoutine={ignore}
                />
              }
            />
          ))}
        </div>
      </GuideGroup>
      <GuideGroup label="Plan sheet · grouped by category, rule, next occurrence or progress, streak and last occurrences, actions">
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
      <GuideGroup label="No plan yet, and statistics with nothing settled">
        <div className={styles["stack"]}>
          <EmptySurface message={NO_PLAN_YET} size="lg" />
          <EmptySurface message={NOTHING_SETTLED} size="lg" />
        </div>
      </GuideGroup>
      <GuideGroup label="Statistics · rates, occurrences per week, kept by weekday, period goals, per plan">
        <div className={styles["stack"]}>
          <PlanStatisticsFigures statistics={planStatistics()} />
        </div>
      </GuideGroup>
    </GuideSection>
  );
}
