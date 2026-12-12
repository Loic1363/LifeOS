import {
  type PlanOccurrence,
  byDueDate,
  isPeriodResult,
  settledOccurrences,
} from "../../../plans/occurrence.js";
import type { PlanTimeline } from "../../../plans/plan-day.js";
import { GOAL_PERIODS, PLAN_CATEGORIES } from "../../../plans/plan-rhythm.js";
import { type FamilyRule, counted } from "../family-rule.js";
import type { AchievementHistory } from "../history.js";
import { type ParameterRules, type Parameters, textOf } from "../parameters.js";
import { countOf, longestSequence, runningBest } from "../series.js";

const CATEGORY_PARAMETER: ParameterRules = {
  planCategory: { kind: "choice", options: PLAN_CATEGORIES },
};

function plansOf(
  history: AchievementHistory,
  parameters: Parameters,
): readonly PlanTimeline[] {
  const category = textOf(parameters, "planCategory");
  return history.plans.filter(
    ({ plan }) => category === null || plan.category === category,
  );
}

function isScheduled(occurrence: PlanOccurrence): boolean {
  return !isPeriodResult(occurrence);
}

function doneDates(occurrences: readonly PlanOccurrence[]) {
  return settledOccurrences(occurrences)
    .filter((occurrence) => occurrence.state === "done")
    .map((occurrence) => occurrence.settledOn);
}

export const planOccurrencesDone: FamilyRule = {
  parameters: CATEGORY_PARAMETER,
  unit: () => counted("time"),
  series: (history, parameters) =>
    countOf(
      plansOf(history, parameters).flatMap(({ timeline }) =>
        doneDates(timeline.filter(isScheduled)),
      ),
    ),
};

export const planOccurrencesInARow: FamilyRule = {
  parameters: CATEGORY_PARAMETER,
  unit: () => counted("time in a row", "times in a row"),
  series: (history, parameters) =>
    runningBest(
      plansOf(history, parameters).flatMap(({ timeline }) =>
        longestSequence(
          settledOccurrences([...timeline].sort(byDueDate))
            .filter(
              (occurrence) =>
                isScheduled(occurrence) && occurrence.state !== "declined",
            )
            .map((occurrence) => ({
              date: occurrence.settledOn,
              kept: occurrence.state === "done",
            })),
        ).map((point) => ({ date: point.date, amount: point.value })),
      ),
    ),
};

export const planGoalsReached: FamilyRule = {
  parameters: {
    ...CATEGORY_PARAMETER,
    period: { kind: "choice", options: GOAL_PERIODS },
  },
  unit: () => counted("goal"),
  series: (history, parameters) => {
    const period = textOf(parameters, "period");
    return countOf(
      plansOf(history, parameters).flatMap(({ timeline }) =>
        doneDates(
          timeline.filter(
            (occurrence) =>
              isPeriodResult(occurrence) &&
              (period === null || occurrence.snapshot.goal?.period === period),
          ),
        ),
      ),
    );
  },
};
