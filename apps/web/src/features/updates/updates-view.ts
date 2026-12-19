import type {
  FailureCode,
  Operation,
  OperationStepKey,
  PlanResponse,
  Release,
  ReleasesState,
  UpdatesResponse,
} from "@lifeos/contracts";
import type { Wording } from "../../style";
import type { StepItem } from "../../ui";

export const RUNBOOK_PATH = "docs/operations/raspberry-pi.md";
export const REGISTRY_TOKEN_SECTION = "the-registry-token";

function dateOf(text: string, { formats }: Wording): string {
  return formats.formatFileDate(new Date(text));
}

export function isRestore(operation: Operation): boolean {
  return operation.direction === "restore";
}

function restoreStepLabel(
  key: OperationStepKey,
  { messages }: Wording,
): string | null {
  const { steps } = messages.updates;
  switch (key) {
    case "start":
      return steps.startLifeOsAgain;
    case "check-health":
    case "rollback-health":
      return steps.checkLifeOsHealthy;
    case "rollback-start":
      return steps.startLifeOsUnchanged;
    default:
      return null;
  }
}

function restoredBackupLabel(operation: Operation, wording: Wording): string {
  const { steps } = wording.messages.updates;
  const restored = operation.restored ?? null;
  if (restored !== null) {
    return steps.restoreOf(dateOf(restored.createdAt, wording));
  }
  return isRestore(operation)
    ? steps.restoreBeforeFreshStart
    : steps.restoreOlderVersion;
}

export function stepLabel(
  key: OperationStepKey,
  operation: Operation,
  wording: Wording,
): string {
  const { steps } = wording.messages.updates;
  const { toVersion, fromVersion } = operation;
  const restoreLabel = isRestore(operation)
    ? restoreStepLabel(key, wording)
    : null;
  if (restoreLabel !== null) {
    return restoreLabel;
  }
  switch (key) {
    case "download":
      return steps.download(toVersion);
    case "back-up":
      return steps.backUp;
    case "stop":
    case "rollback-stop":
      return steps.stop;
    case "restore-backup":
      return restoredBackupLabel(operation, wording);
    case "install-definition":
      return steps.installStack(toVersion);
    case "start":
      return steps.start(toVersion);
    case "check-health":
      return steps.checkHealthy(toVersion);
    case "drop-replaced-database":
    case "rollback-drop-replaced-database":
      return steps.removeKeptDatabase;
    case "update-updater":
      return steps.updateUpdater;
    case "rollback-definition":
      return steps.putStackBack(fromVersion);
    case "rollback-restore":
      return steps.restoreBeforeUpdate;
    case "rollback-start":
      return steps.startAgain(fromVersion);
    case "rollback-health":
      return steps.checkHealthy(fromVersion);
  }
}

export function stepItems(operation: Operation, wording: Wording): StepItem[] {
  return operation.steps.map((step) => ({
    key: step.key,
    label: stepLabel(step.key, operation, wording),
    state: step.state,
  }));
}

export function currentStep(
  operation: Operation,
  wording: Wording,
): string | null {
  const running = operation.steps.find((step) => step.state === "running");
  return running === undefined
    ? null
    : stepLabel(running.key, operation, wording);
}

export function elapsedText(
  operation: Operation,
  now: Date,
  { formats }: Wording,
): string {
  const end =
    operation.finishedAt === null ? now : new Date(operation.finishedAt);
  return formats.formatElapsed(
    end.getTime() - new Date(operation.startedAt).getTime(),
  );
}

export function reasonText(
  { failure, reason }: Pick<Operation, "failure" | "reason">,
  { messages }: Wording,
): string {
  return messages.updates.failureReason(failure, reason ?? "");
}

function restoreSummary(operation: Operation, wording: Wording): string {
  const words = wording.messages.updates;
  const reason = reasonText(operation, wording);
  switch (operation.state) {
    case "running":
      return words.restoreRunning;
    case "succeeded":
      return words.restoreSucceeded;
    case "not-applied":
    case "rolled-back":
      return words.restoreNotApplied(reason);
    case "failed":
      return words.statusSaysWhatToDo(reason);
  }
}

function restoreResultLine(operation: Operation, wording: Wording): string {
  const words = wording.messages.updates;
  switch (operation.state) {
    case "running":
      return currentStep(operation, wording) ?? words.preparing;
    case "succeeded":
      return words.restoreResult;
    case "not-applied":
    case "rolled-back":
      return words.nothingChanged;
    case "failed":
      return words.needsAttention;
  }
}

export function operationOverline(
  operation: Operation,
  { messages }: Wording,
): string {
  const { overlines } = messages.updates;
  const running = operation.state === "running";
  if (isRestore(operation)) {
    return running ? overlines.restoreRunning : overlines.restoreFinished;
  }
  return running
    ? overlines.installationRunning
    : overlines.installationFinished;
}

export function stepsLabel(
  operation: Operation,
  { messages }: Wording,
): string {
  return isRestore(operation)
    ? messages.updates.stepsOfRestore
    : messages.updates.stepsOfInstallation;
}

export function operationTitle(
  operation: Operation,
  { messages }: Wording,
): string {
  const words = messages.updates;
  const { toVersion, fromVersion } = operation;
  if (isRestore(operation)) {
    return words.restoreTitles[operation.state];
  }
  switch (operation.state) {
    case "running":
      return operation.direction === "downgrade"
        ? words.goingBackTo(toVersion)
        : words.installing(toVersion);
    case "succeeded":
      return words.installed(toVersion);
    case "not-applied":
      return words.notInstalled(toVersion);
    case "rolled-back":
      return words.rolledBack(toVersion, fromVersion);
    case "failed":
      return words.rollbackFailed(toVersion, fromVersion);
  }
}

export function operationSummary(
  operation: Operation,
  wording: Wording,
): string {
  if (isRestore(operation)) {
    return restoreSummary(operation, wording);
  }
  const words = wording.messages.updates;
  const reason = reasonText(operation, wording);
  switch (operation.state) {
    case "running":
      return words.installRunning;
    case "succeeded":
      return operation.failure === "handover-failed"
        ? words.restRunsNormally(reason)
        : words.runsHealthy(operation.toVersion);
    case "not-applied":
      return words.stillRuns(operation.fromVersion, reason);
    case "rolled-back":
      return operation.reason === null ? words.notHealthy : reason;
    case "failed":
      return words.statusSaysWhatToDo(reason);
  }
}

export function resultLine(operation: Operation, wording: Wording): string {
  if (isRestore(operation)) {
    return restoreResultLine(operation, wording);
  }
  const words = wording.messages.updates;
  switch (operation.state) {
    case "running":
      return currentStep(operation, wording) ?? words.preparing;
    case "succeeded":
      return words.resultRuns(operation.toVersion);
    case "not-applied":
      return words.resultStillRuns(operation.fromVersion);
    case "rolled-back":
      return words.resultRunsAgain(operation.fromVersion);
    case "failed":
      return words.needsAttention;
  }
}

export function failureAction(
  operation: Operation,
  { messages }: Wording,
): string | null {
  const actions: Readonly<Partial<Record<FailureCode, string>>> =
    messages.updates.failureActions;
  return operation.failure === null
    ? null
    : (actions[operation.failure] ?? null);
}

export function noticeTitle(operation: Operation, wording: Wording): string {
  const words = wording.messages.updates;
  if (operation.trigger === "automatic" && operation.state === "succeeded") {
    return words.updatedOvernight(operation.toVersion);
  }
  if (operation.trigger === "automatic" && operation.state === "not-applied") {
    return words.notInstalledOvernight(operation.toVersion);
  }
  return operationTitle(operation, wording);
}

export function releaseOf(
  updates: UpdatesResponse,
  version: string,
): Release | null {
  return (
    updates.releases.find((release) => release.version === version) ?? null
  );
}

export function runbookUrl(
  updates: UpdatesResponse,
  section: string,
): string | null {
  const release =
    releaseOf(updates, updates.installedVersion) ?? updates.releases[0] ?? null;
  return release === null
    ? null
    : `${release.sourceUrl}${RUNBOOK_PATH}#${section}`;
}

export function releaseDate(release: Release, { formats }: Wording): string {
  return formats.formatDayMonthYear(new Date(release.publishedAt));
}

export function releaseAction(
  release: Release,
  { messages }: Wording,
): string | null {
  if (release.refusal !== null) {
    return null;
  }
  return release.relation === "older"
    ? messages.updates.goBackTo(release.version)
    : messages.updates.install(release.version);
}

export function releaseRefusalText(
  release: Release,
  { messages }: Wording,
): string | null {
  return release.refusal === "no-updater"
    ? messages.updates.noUpdaterInVersion(release.version)
    : null;
}

export function restoreWarning(
  plan: PlanResponse,
  wording: Wording,
): string | null {
  return plan.restore === null
    ? null
    : wording.messages.updates.restoreWarning(
        plan.version,
        dateOf(plan.restore.createdAt, wording),
      );
}

export function planNote(plan: PlanResponse, { messages }: Wording): string {
  const words = messages.updates;
  if (plan.refusal !== null) {
    return words.planRefusal(plan.refusal.code, plan.refusal.message);
  }
  if (plan.direction === "update") {
    return words.planUpdate(plan.version, plan.installedVersion);
  }
  return plan.restore === null ? words.planNothingMigrated(plan.version) : "";
}

export function releasesStateText(
  state: ReleasesState,
  { messages }: Wording,
): string | null {
  const words = messages.updates.releasesState;
  switch (state.status) {
    case "readable":
      return null;
    case "no-token":
      return words.noToken;
    case "not-configured":
      return words.notConfigured;
    case "unreachable":
      return words.unreachable(state.detail ?? "");
    case "refused":
      return words.refused(state.detail ?? "");
  }
}

export function updaterStatusText(
  updates: UpdatesResponse,
  { messages }: Wording,
): string | null {
  const words = messages.updates.updaterState;
  switch (updates.updaterStatus) {
    case "reachable":
      return null;
    case "not-configured":
      return words.notConfigured;
    case "unreachable":
      return words.unreachable;
  }
}

export function stateWord(operation: Operation, { messages }: Wording): string {
  const { restoreStateWords, stateWords } = messages.updates;
  return (isRestore(operation) ? restoreStateWords : stateWords)[
    operation.state
  ];
}

export function historyTitle(
  operation: Operation,
  { messages }: Wording,
): string {
  return isRestore(operation)
    ? messages.updates.undoHistoryTitle
    : `${operation.fromVersion} → ${operation.toVersion}`;
}

export function historyWhen(operation: Operation, wording: Wording): string {
  const trigger = wording.messages.updates.triggerWords[operation.trigger];
  return `${trigger}, ${dateOf(operation.startedAt, wording)}`;
}

export function historyLine(operation: Operation, wording: Wording): string {
  return `${historyTitle(operation, wording)}, ${historyWhen(operation, wording)}`;
}
