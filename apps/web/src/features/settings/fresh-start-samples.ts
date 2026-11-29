import type {
  FreshStartReset,
  FreshStartResponse,
  Operation,
} from "@lifeos/contracts";

const NO_CATEGORY_STARTS = {
  drinks: null,
  outings: null,
  gym: null,
  daily: null,
  milestones: null,
  plans: null,
};

export const NEVER_RESET_STATE: FreshStartResponse = {
  today: "2026-11-27",
  available: true,
  unavailableReason: null,
  trackingStartDate: null,
  categoryStarts: NO_CATEGORY_STARTS,
  lastWeight: { date: "2026-11-15", weightKg: 101 },
  todayWeightKg: null,
  missingWeightDays: 11,
  lastReset: null,
  scoreBuildUp: null,
};

export const WITHOUT_UPDATER_STATE: FreshStartResponse = {
  ...NEVER_RESET_STATE,
  available: false,
  unavailableReason:
    "A fresh start needs the updater, which takes the backup first. This LifeOS runs without it, so nothing was reset.",
};

export const SAMPLE_RESET: FreshStartReset = {
  performedAt: "2026-11-27T21:10:04.000Z",
  startDate: "2026-11-27",
  categories: ["drinks", "outings", "gym", "daily", "milestones"],
  backup: {
    name: "lifeos-2026-11-27T21-10-00Z-pre-reset",
    createdAt: "2026-11-27T21:10:00.000Z",
  },
  todayWeightKg: 99.4,
  estimatedDays: 11,
  undo: {
    state: "available",
    until: "2026-12-04T21:10:04.000Z",
    reason: null,
  },
};

export const EXPIRED_RESET: FreshStartReset = {
  ...SAMPLE_RESET,
  undo: {
    state: "expired",
    until: "2026-12-04T21:10:04.000Z",
    reason: "A reset can be undone for 7 days. That time has passed.",
  },
};

export const AFTER_RESET_STATE: FreshStartResponse = {
  today: "2026-11-27",
  available: true,
  unavailableReason: null,
  trackingStartDate: "2026-11-27",
  categoryStarts: {
    drinks: "2026-11-27",
    outings: "2026-11-27",
    gym: "2026-11-27",
    daily: "2026-11-27",
    milestones: "2026-11-27",
    plans: "2026-11-27",
  },
  lastWeight: { date: "2026-11-15", weightKg: 101 },
  todayWeightKg: 99.4,
  missingWeightDays: 11,
  lastReset: SAMPLE_RESET,
  scoreBuildUp: { day: 1, days: 30 },
};

export const UNDO_OPERATION: Operation = {
  id: "20261128T101500Z-ab12",
  trigger: "user",
  direction: "restore",
  fromVersion: "0.2.1",
  toVersion: "0.2.1",
  state: "running",
  startedAt: "2026-11-28T10:15:00.000Z",
  finishedAt: null,
  steps: [
    {
      key: "stop",
      state: "done",
      startedAt: "2026-11-28T10:15:00.000Z",
      finishedAt: "2026-11-28T10:15:04.000Z",
    },
    {
      key: "restore-backup",
      state: "running",
      startedAt: "2026-11-28T10:15:04.000Z",
      finishedAt: null,
    },
    { key: "start", state: "waiting", startedAt: null, finishedAt: null },
    {
      key: "check-health",
      state: "waiting",
      startedAt: null,
      finishedAt: null,
    },
    {
      key: "drop-replaced-database",
      state: "waiting",
      startedAt: null,
      finishedAt: null,
    },
  ],
  failure: null,
  reason: null,
  backup: null,
  restored: SAMPLE_RESET.backup,
  runningVersion: "0.2.1",
  hasLog: false,
};
