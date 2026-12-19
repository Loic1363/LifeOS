import type {
  CheckState,
  Operation,
  ServiceState,
  SystemStatusResponse,
} from "@lifeos/contracts";
import type { Wording } from "../../style";
import { lastResetAction, lastResetStatus } from "../settings/fresh-start-view";
import { isRestore, reasonText } from "./updates-view";

export interface StatusRow {
  readonly key: string;
  readonly state: CheckState;
  readonly title: string;
  readonly detail: string;
  readonly action?: string;
}

const ORDER: readonly CheckState[] = ["problem", "warning", "unknown", "ok"];

function withAction(
  row: Omit<StatusRow, "action">,
  action: string | null,
): StatusRow {
  return action === null ? row : { ...row, action };
}

export function serviceText(
  service: ServiceState,
  { messages }: Wording,
): string {
  const words = messages.updates.status;
  if (service.state === "exited") {
    return service.exitCode === 0
      ? words.serviceDone(service.service)
      : words.serviceStopped(service.service, String(service.exitCode));
  }
  return words.serviceState(
    service.service,
    service.state,
    service.health === "none" ? null : service.health,
  );
}

function servicesRow(
  status: SystemStatusResponse,
  wording: Wording,
): StatusRow {
  const words = wording.messages.updates.status;
  const { state, items } = status.services;
  const failing = items.filter(
    (item) =>
      (item.state === "exited" && item.exitCode !== 0) ||
      (item.state !== "exited" && item.state !== "running") ||
      item.health === "unhealthy",
  );
  const detail =
    state === "unknown"
      ? words.servicesUnknown
      : failing.length > 0
        ? words.servicesFailing(
            failing.map((service) => serviceText(service, wording)),
          )
        : words.servicesRun(items.length);
  return withAction(
    { key: "services", state, title: words.services, detail },
    state === "problem" ? words.servicesAction : null,
  );
}

function databaseRow(
  status: SystemStatusResponse,
  { messages }: Wording,
): StatusRow {
  const words = messages.updates.status;
  return withAction(
    {
      key: "database",
      state: status.database.state,
      title: words.database,
      detail: status.database.up ? words.databaseAnswers : words.databaseSilent,
    },
    status.database.up ? null : words.databaseAction,
  );
}

function backupRow(
  status: SystemStatusResponse,
  now: Date,
  { messages, formats }: Wording,
): StatusRow {
  const words = messages.updates.status;
  const { last, stale, state } = status.backup;
  const row = { key: "backup", state, title: words.lastBackup };
  if (last === null) {
    return { ...row, detail: words.noBackup, action: words.noBackupAction };
  }
  const created = new Date(last.createdAt);
  return withAction(
    {
      ...row,
      detail: words.backup(
        formats.formatFileDate(created),
        formats.formatTimeAgo(created, now),
        messages.settings.about.backupKinds[last.kind],
        formats.formatBytes(last.sizeBytes),
      ),
    },
    stale ? words.staleBackupAction : null,
  );
}

function operationRow(
  status: SystemStatusResponse,
  wording: Wording,
): StatusRow {
  const words = wording.messages.updates.status;
  const { last, state } = status.operation;
  const row = { key: "operation", state, title: words.lastOperation };
  if (last === null) {
    return { ...row, detail: words.noOperation };
  }
  const when = wording.formats.formatFileDate(
    new Date(last.finishedAt ?? last.startedAt),
  );
  return withAction(
    {
      ...row,
      detail: isRestore(last)
        ? restoreDetail(last, when, wording)
        : updateDetail(last, when, wording),
    },
    state === "ok" ? null : words.operationAction,
  );
}

function failureDetail(last: Operation, wording: Wording): string {
  return last.reason === null
    ? wording.messages.updates.status.didNotSucceed
    : reasonText(last, wording);
}

function restoreDetail(
  last: Operation,
  when: string,
  wording: Wording,
): string {
  const words = wording.messages.updates.status;
  switch (last.state) {
    case "succeeded":
      return words.undone(when);
    case "running":
      return words.undoing;
    default:
      return words.undoFailed(when, failureDetail(last, wording));
  }
}

function updateDetail(last: Operation, when: string, wording: Wording): string {
  const words = wording.messages.updates.status;
  switch (last.state) {
    case "succeeded":
      return words.installedOn(
        last.toVersion,
        when,
        last.failure === null ? null : reasonText(last, wording),
      );
    case "running":
      return words.beingInstalled(last.toVersion);
    default:
      return words.updateFailed(
        last.toVersion,
        when,
        failureDetail(last, wording),
      );
  }
}

function dataDiskRow(
  status: SystemStatusResponse,
  { messages, formats }: Wording,
): StatusRow {
  const words = messages.updates.status;
  const disk = status.dataDisk;
  const detail =
    disk.freeBytes === null || disk.totalBytes === null
      ? words.dataDiskUnknown
      : words.dataDiskSpace(
          formats.formatDriveSpace(disk.freeBytes, disk.totalBytes),
        );
  const warning = disk.state === "warning" ? words.dataDiskWarning : null;
  return withAction(
    { key: "dataDisk", state: disk.state, title: words.dataDisk, detail },
    disk.updatesRefused ? words.dataDiskRefused : warning,
  );
}

function shareDiskRow(
  status: SystemStatusResponse,
  { messages, formats }: Wording,
): StatusRow {
  const words = messages.updates.status;
  const disk = status.shareDisk;
  const detail = !disk.configured
    ? words.filesNotSetUp
    : disk.freeBytes === null || disk.totalBytes === null
      ? words.shareDiskUnknown
      : words.shareDiskSpace(
          formats.formatDriveSpace(disk.freeBytes, disk.totalBytes),
        );
  return withAction(
    { key: "shareDisk", state: disk.state, title: words.shareDisk, detail },
    disk.state === "problem" || disk.state === "warning"
      ? words.shareDiskAction
      : null,
  );
}

function updaterRow(
  status: SystemStatusResponse,
  { messages }: Wording,
): StatusRow {
  const words = messages.updates.status;
  return withAction(
    {
      key: "updater",
      state: status.updater.state,
      title: words.updater,
      detail: words.updaterStates[status.updater.status],
    },
    status.updater.status === "unreachable" ? words.updaterAction : null,
  );
}

function releasesDetail(
  { releasesState }: SystemStatusResponse["releases"],
  checked: string,
  { messages }: Wording,
): string {
  const words = messages.updates.status;
  switch (releasesState.status) {
    case "readable":
      return words.releasesReadable(checked);
    case "no-token":
      return words.releasesNoToken;
    case "not-configured":
      return words.releasesNotConfigured;
    case "unreachable":
      return words.releasesUnreachable(releasesState.detail, checked);
    case "refused":
      return words.releasesRefused(releasesState.detail);
  }
}

function releasesAction(
  { releasesState }: SystemStatusResponse["releases"],
  { messages }: Wording,
): string | null {
  const words = messages.updates.status;
  switch (releasesState.status) {
    case "no-token":
      return words.enterReleasesToken;
    case "refused":
      return words.renewReleasesToken;
    default:
      return null;
  }
}

function releasesRow(
  { releases }: SystemStatusResponse,
  now: Date,
  wording: Wording,
): StatusRow {
  const words = wording.messages.updates.status;
  const { checkedAt } = releases.releasesState;
  const checked =
    checkedAt === null
      ? ""
      : words.releasesChecked(
          wording.formats.formatTimeAgo(new Date(checkedAt), now),
        );
  return withAction(
    {
      key: "releases",
      state: releases.state,
      title: words.releases,
      detail: releasesDetail(releases, checked, wording),
    },
    releasesAction(releases, wording),
  );
}

function expiryDetail(
  expiresOn: string | null,
  daysLeft: number | null,
  { messages, formats }: Wording,
): string {
  const words = messages.updates.status;
  return expiresOn === null || daysLeft === null
    ? words.expiryUnknown
    : words.expiry(formats.formatDaysLeft(daysLeft), expiresOn);
}

function needsRenewal(state: CheckState): boolean {
  return state === "warning" || state === "problem";
}

function releasesTokenRow(
  status: SystemStatusResponse,
  wording: Wording,
): StatusRow {
  const words = wording.messages.updates.status;
  const token = status.releasesToken;
  return withAction(
    {
      key: "releasesToken",
      state: token.state,
      title: words.releasesToken,
      detail: token.set
        ? expiryDetail(token.expiresOn, token.daysLeft, wording)
        : words.noReleasesToken,
    },
    needsRenewal(token.state) ? words.renewReleasesToken : null,
  );
}

function registryTokenRow(
  status: SystemStatusResponse,
  wording: Wording,
): StatusRow {
  const words = wording.messages.updates.status;
  const token = status.registryToken;
  const row = {
    key: "registryToken",
    state: token.state,
    title: words.registryToken,
  };
  if (token.refused) {
    return {
      ...row,
      detail: words.registryRefused,
      action: words.registryRefusedAction,
    };
  }
  return withAction(
    {
      ...row,
      detail:
        token.expiresOn === null
          ? words.registryUnknown
          : expiryDetail(token.expiresOn, token.daysLeft, wording),
    },
    needsRenewal(token.state) ? words.renewRegistryToken : null,
  );
}

function freshStartRow(
  status: SystemStatusResponse,
  wording: Wording,
): StatusRow {
  const { state, last } = status.freshStart;
  return withAction(
    {
      key: "freshStart",
      state,
      title: wording.messages.updates.status.lastFreshStart,
      detail: lastResetStatus(last, wording),
    },
    lastResetAction(last, wording),
  );
}

export function statusRows(
  status: SystemStatusResponse,
  now: Date,
  wording: Wording,
): StatusRow[] {
  const rows = [
    servicesRow(status, wording),
    databaseRow(status, wording),
    backupRow(status, now, wording),
    operationRow(status, wording),
    dataDiskRow(status, wording),
    shareDiskRow(status, wording),
    updaterRow(status, wording),
    releasesRow(status, now, wording),
    releasesTokenRow(status, wording),
    registryTokenRow(status, wording),
    freshStartRow(status, wording),
  ];
  return ORDER.flatMap((state) => rows.filter((row) => row.state === state));
}

export function statusHeadline(
  rows: readonly StatusRow[],
  { messages }: Wording,
): {
  readonly state: CheckState;
  readonly text: string;
} {
  const words = messages.updates.status;
  const problems = rows.filter((row) => row.state === "problem").length;
  const warnings = rows.filter((row) => row.state === "warning").length;
  if (problems > 0) {
    return { state: "problem", text: words.problems(problems) };
  }
  return warnings > 0
    ? { state: "warning", text: words.warnings(warnings) }
    : { state: "ok", text: words.fine };
}
