import type {
  BackupReference,
  FailureCode,
  Operation,
  OperationState,
  OperationStepKey,
  OperationTrigger,
  StepState,
  UpdatePlan,
} from "@lifeos/contracts";
import type { MigrationLevel } from "./update-plan.ts";

export interface OperationProgress {
  readonly levelBefore: MigrationLevel | null;
  readonly plannedRestore: BackupReference | null;
  readonly replacedDatabase: string | null;
  readonly definitionSwapped: boolean;
  readonly servicesStopped: boolean;
  readonly handoverStarted: boolean;
  readonly expectedUpdaterVersion: string | null;
}

export interface StoredOperation {
  readonly operation: Operation;
  readonly progress: OperationProgress;
}

export interface NewOperation {
  readonly id: string;
  readonly trigger: OperationTrigger;
  readonly plan: UpdatePlan;
  readonly now: Date;
}

const FIRST_STEPS: readonly OperationStepKey[] = ["download", "back-up"];
const RESTORE_STEPS: readonly OperationStepKey[] = ["stop", "restore-backup"];
const APPLY_STEPS: readonly OperationStepKey[] = [
  "install-definition",
  "start",
  "check-health",
];

export function forwardSteps(restores: boolean): OperationStepKey[] {
  return [
    ...FIRST_STEPS,
    ...(restores ? RESTORE_STEPS : []),
    ...APPLY_STEPS,
    ...(restores ? (["drop-replaced-database"] as const) : []),
    "update-updater",
  ];
}

export interface RollbackShape {
  readonly definitionSwapped: boolean;
  readonly restores: boolean;
}

export function rollbackSteps(shape: RollbackShape): OperationStepKey[] {
  return [
    ...(shape.definitionSwapped ? (["rollback-definition"] as const) : []),
    ...(shape.restores ? (["rollback-stop", "rollback-restore"] as const) : []),
    "rollback-start",
    "rollback-health",
    ...(shape.restores ? (["rollback-drop-replaced-database"] as const) : []),
  ];
}

export interface NewRestore {
  readonly id: string;
  readonly version: string;
  readonly backup: BackupReference;
  readonly now: Date;
}

export const RESTORE_OPERATION_STEPS: readonly OperationStepKey[] = [
  "stop",
  "restore-backup",
  "start",
  "check-health",
  "drop-replaced-database",
];

export function newRestoreOperation(request: NewRestore): StoredOperation {
  return {
    operation: {
      id: request.id,
      trigger: "user",
      direction: "restore",
      fromVersion: request.version,
      toVersion: request.version,
      state: "running",
      startedAt: request.now.toISOString(),
      finishedAt: null,
      steps: RESTORE_OPERATION_STEPS.map((key) => ({
        key,
        state: "waiting",
        startedAt: null,
        finishedAt: null,
      })),
      failure: null,
      reason: null,
      backup: null,
      restored: null,
      runningVersion: request.version,
      hasLog: false,
    },
    progress: {
      levelBefore: null,
      plannedRestore: request.backup,
      replacedDatabase: null,
      definitionSwapped: false,
      servicesStopped: false,
      handoverStarted: false,
      expectedUpdaterVersion: null,
    },
  };
}

export function isRestoreOperation(stored: StoredOperation): boolean {
  return stored.operation.direction === "restore";
}

export function newOperation(request: NewOperation): StoredOperation {
  const restores = request.plan.restore !== null;
  return {
    operation: {
      id: request.id,
      trigger: request.trigger,
      direction: request.plan.direction,
      fromVersion: request.plan.installedVersion,
      toVersion: request.plan.version,
      state: "running",
      startedAt: request.now.toISOString(),
      finishedAt: null,
      steps: forwardSteps(restores).map((key) => ({
        key,
        state: "waiting",
        startedAt: null,
        finishedAt: null,
      })),
      failure: null,
      reason: null,
      backup: null,
      restored: null,
      runningVersion: request.plan.installedVersion,
      hasLog: false,
    },
    progress: {
      levelBefore: null,
      plannedRestore: request.plan.restore,
      replacedDatabase: null,
      definitionSwapped: false,
      servicesStopped: false,
      handoverStarted: false,
      expectedUpdaterVersion: null,
    },
  };
}

function withStep(
  stored: StoredOperation,
  key: OperationStepKey,
  change: (state: StepState) => {
    state: StepState;
    startedAt?: string;
    finishedAt?: string;
  },
): StoredOperation {
  return {
    ...stored,
    operation: {
      ...stored.operation,
      steps: stored.operation.steps.map((step) => {
        if (step.key !== key) {
          return step;
        }
        const changed = change(step.state);
        return {
          ...step,
          state: changed.state,
          startedAt: changed.startedAt ?? step.startedAt,
          finishedAt: changed.finishedAt ?? step.finishedAt,
        };
      }),
    },
  };
}

export function stepStarted(
  stored: StoredOperation,
  key: OperationStepKey,
  now: Date,
): StoredOperation {
  return withStep(stored, key, () => ({
    state: "running",
    startedAt: now.toISOString(),
  }));
}

export function stepEnded(
  stored: StoredOperation,
  key: OperationStepKey,
  state: "done" | "failed" | "skipped",
  now: Date,
): StoredOperation {
  return withStep(stored, key, () => ({
    state,
    finishedAt: now.toISOString(),
  }));
}

export function runningStep(stored: StoredOperation): OperationStepKey | null {
  return (
    stored.operation.steps.find((step) => step.state === "running")?.key ?? null
  );
}

export function hasStep(
  stored: StoredOperation,
  key: OperationStepKey,
): boolean {
  return stored.operation.steps.some((step) => step.key === key);
}

export function skipWaitingSteps(
  stored: StoredOperation,
  now: Date,
): StoredOperation {
  return {
    ...stored,
    operation: {
      ...stored.operation,
      steps: stored.operation.steps.map((step) =>
        step.state === "waiting" || step.state === "running"
          ? {
              ...step,
              state: step.state === "running" ? "failed" : "skipped",
              finishedAt: step.state === "running" ? now.toISOString() : null,
            }
          : step,
      ),
    },
  };
}

export function withSteps(
  stored: StoredOperation,
  keys: readonly OperationStepKey[],
): StoredOperation {
  return {
    ...stored,
    operation: {
      ...stored.operation,
      steps: [
        ...stored.operation.steps,
        ...keys.map((key) => ({
          key,
          state: "waiting" as const,
          startedAt: null,
          finishedAt: null,
        })),
      ],
    },
  };
}

export function withRollbackSteps(
  stored: StoredOperation,
  shape: RollbackShape,
): StoredOperation {
  return withSteps(stored, rollbackSteps(shape));
}

export function retryingSteps(
  stored: StoredOperation,
  keys: readonly OperationStepKey[],
  now: Date,
): StoredOperation {
  return {
    ...stored,
    operation: {
      ...stored.operation,
      steps: stored.operation.steps.map((step) =>
        keys.includes(step.key)
          ? { ...step, state: "waiting", startedAt: null, finishedAt: null }
          : step.state === "running"
            ? { ...step, state: "failed", finishedAt: now.toISOString() }
            : step,
      ),
    },
  };
}

export function withFailure(
  stored: StoredOperation,
  failure: FailureCode,
  reason: string,
): StoredOperation {
  return {
    ...stored,
    operation: { ...stored.operation, failure, reason },
  };
}

export function finishedAs(
  stored: StoredOperation,
  state: Exclude<OperationState, "running">,
  runningVersion: string,
  now: Date,
): StoredOperation {
  return {
    ...stored,
    operation: {
      ...stored.operation,
      state,
      runningVersion,
      finishedAt: now.toISOString(),
    },
  };
}

export function withProgress(
  stored: StoredOperation,
  change: Partial<OperationProgress>,
): StoredOperation {
  return { ...stored, progress: { ...stored.progress, ...change } };
}

export function withOperation(
  stored: StoredOperation,
  change: Partial<Operation>,
): StoredOperation {
  return { ...stored, operation: { ...stored.operation, ...change } };
}

export function operationIdOf(now: Date, randomHex: string): string {
  const stamp = now
    .toISOString()
    .slice(0, 19)
    .replaceAll("-", "")
    .replaceAll(":", "");
  return `${stamp}Z-${randomHex}`;
}
