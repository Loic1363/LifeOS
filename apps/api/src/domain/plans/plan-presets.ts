import type { PlanDetails } from "./plan.js";

export interface PlanPreset extends PlanDetails {
  readonly key: string;
}

export const PLAN_PRESETS: readonly PlanPreset[] = [
  {
    key: "tidy-the-room",
    category: "home",
    name: "Tidy the room",
    link: null,
    rhythm: { kind: "interval", every: 10, unit: "days", toleranceDays: 3 },
    targetKm: null,
  },
  {
    key: "vacuum",
    category: "home",
    name: "Vacuum",
    link: null,
    rhythm: { kind: "interval", every: 17, unit: "days", toleranceDays: 3 },
    targetKm: null,
  },
  {
    key: "clean",
    category: "home",
    name: "Clean",
    link: null,
    rhythm: { kind: "interval", every: 14, unit: "days", toleranceDays: 3 },
    targetKm: null,
  },
  {
    key: "change-the-sheets",
    category: "home",
    name: "Change the sheets",
    link: null,
    rhythm: { kind: "monthly", dayOfMonth: 1, toleranceDays: 3 },
    targetKm: null,
  },
];
