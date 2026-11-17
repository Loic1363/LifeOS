import { compareCalendarDates } from "../../../calendar/calendar-date.js";
import type { LoggedWeight } from "../../../weight/logged-weight.js";
import { corridorAt } from "../../../weight/corridor.js";
import { corridorPosition } from "../../../weight/plan-status.js";
import { type WeightPlan, weightPlanOf } from "../../../weight/weight-plan.js";
import {
  type FamilyRule,
  NO_PARAMETERS,
  counted,
  measuredIn,
} from "../family-rule.js";
import type { AchievementHistory } from "../history.js";
import { flagOf, numberOf } from "../parameters.js";
import {
  countOf,
  longestSequence,
  longestStretchOfDays,
  runningBest,
} from "../series.js";

function weighInsOf(history: AchievementHistory): readonly LoggedWeight[] {
  return history.days
    .flatMap((day) =>
      day.weightKg === null ? [] : [{ date: day.date, weightKg: day.weightKg }],
    )
    .sort((left, right) => compareCalendarDates(left.date, right.date));
}

function isOnPlan(plan: WeightPlan, weighIn: LoggedWeight): boolean {
  if (compareCalendarDates(weighIn.date, plan.startDate) < 0) {
    return false;
  }
  const corridor = corridorAt(plan, weighIn.date);
  return (
    corridorPosition(
      plan,
      weighIn.weightKg,
      corridor.fastKg,
      corridor.slowKg,
    ) !== "behind"
  );
}

export const kilogramsLost: FamilyRule = {
  parameters: NO_PARAMETERS,
  unit: () => measuredIn("kg"),
  series: (history) => {
    const weighIns = weighInsOf(history);
    const first = weighIns[0];
    return first === undefined
      ? []
      : runningBest(
          weighIns.map((weighIn) => ({
            date: weighIn.date,
            amount: first.weightKg - weighIn.weightKg,
          })),
        );
  },
};

export const weighIns: FamilyRule = {
  parameters: {
    belowKg: { kind: "number", minimum: 1 },
    atTarget: { kind: "flag" },
  },
  unit: () => counted("weigh-in"),
  series: (history, parameters) => {
    const belowKg = numberOf(parameters, "belowKg");
    const targetKg = history.goals.targetWeightKg;
    const all = weighInsOf(history);
    const firstKg = all[0]?.weightKg ?? null;
    const reachesTarget = (weightKg: number): boolean =>
      targetKg !== null &&
      firstKg !== null &&
      (firstKg >= targetKg ? weightKg <= targetKg : weightKg >= targetKg);
    return countOf(
      all
        .filter(
          (weighIn) =>
            (belowKg === null || weighIn.weightKg < belowKg) &&
            (!flagOf(parameters, "atTarget") ||
              reachesTarget(weighIn.weightKg)),
        )
        .map((weighIn) => weighIn.date),
    );
  },
};

export const weighInsInARow: FamilyRule = {
  parameters: { onPlan: { kind: "flag" } },
  unit: (parameters) =>
    flagOf(parameters, "onPlan")
      ? counted("weigh-in in a row", "weigh-ins in a row")
      : counted("day in a row", "days in a row"),
  series: (history, parameters) => {
    const all = weighInsOf(history);
    if (!flagOf(parameters, "onPlan")) {
      return longestStretchOfDays(all.map((weighIn) => weighIn.date));
    }
    const plan = weightPlanOf(history.goals);
    return plan === null
      ? []
      : longestSequence(
          all.map((weighIn) => ({
            date: weighIn.date,
            kept: isOnPlan(plan, weighIn),
          })),
        );
  },
};
