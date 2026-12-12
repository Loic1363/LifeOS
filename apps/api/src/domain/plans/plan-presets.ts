import type { PlanDetails } from "./plan.js";
import type { FrequencyRhythm } from "./plan-rhythm.js";

export interface PlanPreset extends PlanDetails {
  readonly key: string;
}

function everyWeeks(weeks: number): FrequencyRhythm {
  return {
    kind: "frequency",
    period: "week",
    everyWeeks: weeks,
    unit: "times",
    amount: 1,
  };
}

export const PLAN_PRESETS: readonly PlanPreset[] = [
  {
    key: "tidy-the-room",
    category: "home",
    name: "Tidy the room",
    link: null,
    rhythm: everyWeeks(1),
    targetKm: null,
  },
  {
    key: "vacuum",
    category: "home",
    name: "Vacuum",
    link: null,
    rhythm: everyWeeks(2),
    targetKm: null,
  },
  {
    key: "clean",
    category: "home",
    name: "Clean",
    link: null,
    rhythm: everyWeeks(2),
    targetKm: null,
  },
  {
    key: "change-the-sheets",
    category: "home",
    name: "Change the sheets",
    link: null,
    rhythm: {
      kind: "frequency",
      period: "month",
      everyWeeks: 1,
      unit: "times",
      amount: 1,
    },
    targetKm: null,
  },
];
