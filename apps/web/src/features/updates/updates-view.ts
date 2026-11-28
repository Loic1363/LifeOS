import type {
  FailureCode,
  Operation,
  OperationStepKey,
  PlanResponse,
  Release,
  ReleasesState,
  UpdatesResponse,
} from "@lifeos/contracts";
import { formatElapsed, formatFileDate } from "../../style";
import type { StepItem } from "../../ui";

export const RUNBOOK_PATH = "docs/operations/raspberry-pi.md";
export const REGISTRY_TOKEN_SECTION = "the-registry-token";

function dateOf(text: string): string {
  return formatFileDate(new Date(text));
}

export function isRestore(operation: Operation): boolean {
  return operation.direction === "restore";
}

const RESTORE_STEP_LABELS: Readonly<Partial<Record<OperationStepKey, string>>> =
  {
    start: "Start LifeOS again",
    "check-health": "Check that LifeOS is healthy",
    "rollback-start": "Start LifeOS again, unchanged",
    "rollback-health": "Check that LifeOS is healthy",
  };

export function stepLabel(key: OperationStepKey, operation: Operation): string {
  const { toVersion, fromVersion } = operation;
  const restored = operation.restored ?? null;
  const restoreLabel = isRestore(operation)
    ? RESTORE_STEP_LABELS[key]
    : undefined;
  if (restoreLabel !== undefined) {
    return restoreLabel;
  }
  switch (key) {
    case "download":
      return `Download version ${toVersion}`;
    case "back-up":
      return "Back up the database";
    case "stop":
    case "rollback-stop":
      return "Stop LifeOS";
    case "restore-backup":
      return restored === null
        ? isRestore(operation)
          ? "Restore the backup taken before the fresh start"
          : "Restore the backup of the older version"
        : `Restore the backup of ${dateOf(restored.createdAt)}`;
    case "install-definition":
      return `Install the stack of ${toVersion}`;
    case "start":
      return `Start ${toVersion}`;
    case "check-health":
      return `Check that ${toVersion} is healthy`;
    case "drop-replaced-database":
    case "rollback-drop-replaced-database":
      return "Remove the database kept aside";
    case "update-updater":
      return "Update the updater";
    case "rollback-definition":
      return `Put the stack of ${fromVersion} back`;
    case "rollback-restore":
      return "Restore the backup taken before the update";
    case "rollback-start":
      return `Start ${fromVersion} again`;
    case "rollback-health":
      return `Check that ${fromVersion} is healthy`;
  }
}

export function stepItems(operation: Operation): StepItem[] {
  return operation.steps.map((step) => ({
    key: step.key,
    label: stepLabel(step.key, operation),
    state: step.state,
  }));
}

export function currentStep(operation: Operation): string | null {
  const running = operation.steps.find((step) => step.state === "running");
  return running === undefined ? null : stepLabel(running.key, operation);
}

export function elapsedText(operation: Operation, now: Date): string {
  const end =
    operation.finishedAt === null ? now : new Date(operation.finishedAt);
  return formatElapsed(end.getTime() - new Date(operation.startedAt).getTime());
}

const RESTORE_TITLES: Readonly<Record<Operation["state"], string>> = {
  running: "Undoing the fresh start",
  succeeded: "The fresh start was undone",
  "not-applied": "The fresh start was not undone",
  "rolled-back": "The fresh start was not undone",
  failed: "The undo of the fresh start failed",
};

function restoreSummary(operation: Operation): string {
  switch (operation.state) {
    case "running":
      return "LifeOS restarts during the restore: this page reconnects by itself.";
    case "succeeded":
      return "Your data is back as it was just before the fresh start. Reload the page to see it.";
    case "not-applied":
    case "rolled-back":
      return `Nothing changed: the fresh start is still in place. ${operation.reason ?? ""}`.trim();
    case "failed":
      return `${operation.reason ?? ""} System status says what to do.`.trim();
  }
}

function restoreResultLine(operation: Operation): string {
  switch (operation.state) {
    case "running":
      return currentStep(operation) ?? "Preparing…";
    case "succeeded":
      return "The data from before the fresh start is back.";
    case "not-applied":
    case "rolled-back":
      return "Nothing changed.";
    case "failed":
      return "LifeOS needs attention.";
  }
}

export function operationOverline(operation: Operation): string {
  const kind = isRestore(operation) ? "Restore" : "Installation";
  return operation.state === "running"
    ? `${kind} in progress`
    : `${kind} finished`;
}

export function stepsLabel(operation: Operation): string {
  return isRestore(operation)
    ? "Steps of the restore"
    : "Steps of the installation";
}

export function operationTitle(operation: Operation): string {
  if (isRestore(operation)) {
    return RESTORE_TITLES[operation.state];
  }
  const going =
    operation.direction === "downgrade" ? "Going back to" : "Installing";
  switch (operation.state) {
    case "running":
      return `${going} LifeOS ${operation.toVersion}`;
    case "succeeded":
      return `LifeOS ${operation.toVersion} is installed`;
    case "not-applied":
      return `LifeOS ${operation.toVersion} was not installed`;
    case "rolled-back":
      return `Version ${operation.toVersion} failed and LifeOS went back to ${operation.fromVersion}`;
    case "failed":
      return `Version ${operation.toVersion} failed, and going back to ${operation.fromVersion} failed too`;
  }
}

export function operationSummary(operation: Operation): string {
  if (isRestore(operation)) {
    return restoreSummary(operation);
  }
  switch (operation.state) {
    case "running":
      return "LifeOS restarts during the installation: this page reconnects by itself.";
    case "succeeded":
      return operation.failure === "handover-failed"
        ? `${operation.reason ?? ""} Everything else runs normally.`.trim()
        : `Version ${operation.toVersion} runs and is healthy. Reload the page to use it.`;
    case "not-applied":
      return `Nothing changed: version ${operation.fromVersion} still runs. ${operation.reason ?? ""}`.trim();
    case "rolled-back":
      return operation.reason ?? "The new version did not become healthy.";
    case "failed":
      return `${operation.reason ?? ""} System status says what to do.`.trim();
  }
}

export function resultLine(operation: Operation): string {
  if (isRestore(operation)) {
    return restoreResultLine(operation);
  }
  switch (operation.state) {
    case "running":
      return currentStep(operation) ?? "Preparing…";
    case "succeeded":
      return `LifeOS ${operation.toVersion} runs.`;
    case "not-applied":
      return `Nothing changed: LifeOS ${operation.fromVersion} still runs.`;
    case "rolled-back":
      return `LifeOS runs ${operation.fromVersion} again.`;
    case "failed":
      return "LifeOS needs attention.";
  }
}

const FAILURE_ACTIONS: Readonly<Partial<Record<FailureCode, string>>> = {
  "pull-unauthorized":
    "Renew the registry token on the server, as the runbook explains, then install the version again.",
  "pull-failed":
    "Check that the server reaches the internet, then install the version again.",
  "backup-failed":
    "Nothing was installed. Check the free space and the backup service in System status.",
  "health-timeout":
    "The details show the logs of the services that did not start.",
  unhealthy: "The details show the logs of the service that kept stopping.",
  "migration-failed": "The details show the logs of the migrations.",
  "rollback-failed":
    "LifeOS may not run normally. Follow System status, or the command-line way of the runbook.",
};

export function failureAction(operation: Operation): string | null {
  return operation.failure === null
    ? null
    : (FAILURE_ACTIONS[operation.failure] ?? null);
}

export function noticeTitle(operation: Operation): string {
  if (operation.trigger === "automatic" && operation.state === "succeeded") {
    return `LifeOS was updated to ${operation.toVersion} overnight`;
  }
  if (operation.trigger === "automatic" && operation.state === "not-applied") {
    return `Version ${operation.toVersion} was not installed overnight`;
  }
  return operationTitle(operation);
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

export function releaseDate(release: Release): string {
  return formatFileDate(new Date(release.publishedAt)).split(",")[0] ?? "";
}

export function releaseAction(release: Release): string | null {
  if (release.refusal !== null) {
    return null;
  }
  return release.relation === "older"
    ? `Go back to ${release.version}`
    : `Install ${release.version}`;
}

export function releaseRefusalText(release: Release): string | null {
  switch (release.refusal) {
    case "no-updater":
      return `Version ${release.version} has no updater, so going back to it is done from the command line (runbook, "Go back to an earlier version").`;
    default:
      return null;
  }
}

export function restoreWarning(plan: PlanResponse): string | null {
  if (plan.restore === null) {
    return null;
  }
  const date = dateOf(plan.restore.createdAt);
  return `Going back to ${plan.version} restores the backup of ${date}, taken when LifeOS left ${plan.version}. Everything entered in LifeOS since ${date} will be lost from LifeOS. It is kept in a backup taken just before the restore, so it can still be recovered from the command line.`;
}

export function planNote(plan: PlanResponse): string {
  if (plan.refusal !== null) {
    return plan.refusal.message;
  }
  if (plan.direction === "update") {
    return `LifeOS backs up the database, installs ${plan.version}, checks that it is healthy and goes back to ${plan.installedVersion} by itself if it is not.`;
  }
  return plan.restore === null
    ? `Nothing migrated the database since ${plan.version}, so no backup needs to be restored. A backup is taken first.`
    : "";
}

export function releasesStateText(state: ReleasesState): string | null {
  switch (state.status) {
    case "readable":
      return null;
    case "no-token":
      return "Releases cannot be read: no releases token is set. Enter one under Tokens.";
    case "not-configured":
      return "This build does not know its repository, so it cannot read releases.";
    case "unreachable":
      return `Releases cannot be read right now. ${state.detail ?? ""}`.trim();
    case "refused":
      return `GitHub refused the releases token. ${state.detail ?? ""} Enter a new one under Tokens.`;
  }
}

export function updaterStatusText(updates: UpdatesResponse): string | null {
  switch (updates.updaterStatus) {
    case "reachable":
      return null;
    case "not-configured":
      return "This LifeOS runs without its updater: versions are installed from the command line.";
    case "unreachable":
      return "The updater does not answer, so nothing can be installed right now. System status says what to do.";
  }
}

export const STATE_WORDS: Readonly<Record<Operation["state"], string>> = {
  running: "In progress",
  succeeded: "Installed",
  "not-applied": "Not installed",
  "rolled-back": "Went back",
  failed: "Needs attention",
};

export const TRIGGER_WORDS: Readonly<Record<Operation["trigger"], string>> = {
  user: "from LifeOS",
  automatic: "automatically",
  "command-line": "from the command line",
};

const RESTORE_STATE_WORDS: Readonly<Record<Operation["state"], string>> = {
  running: "In progress",
  succeeded: "Undone",
  "not-applied": "Not undone",
  "rolled-back": "Not undone",
  failed: "Needs attention",
};

export const UNDO_HISTORY_TITLE = "Undo of the fresh start";

export function stateWord(operation: Operation): string {
  return (isRestore(operation) ? RESTORE_STATE_WORDS : STATE_WORDS)[
    operation.state
  ];
}

export function historyTitle(operation: Operation): string {
  return isRestore(operation)
    ? UNDO_HISTORY_TITLE
    : `${operation.fromVersion} → ${operation.toVersion}`;
}

export function historyLine(operation: Operation): string {
  return `${historyTitle(operation)}, ${historyWhen(operation)}`;
}

export function historyWhen(operation: Operation): string {
  return `${TRIGGER_WORDS[operation.trigger]}, ${dateOf(operation.startedAt)}`;
}
