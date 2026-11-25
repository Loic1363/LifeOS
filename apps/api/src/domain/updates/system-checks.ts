import { TOKEN_EXPIRY_WARNING_DAYS } from "./update-schedule.js";

export type CheckState = "ok" | "warning" | "problem" | "unknown";

export type UpdaterStatus = "reachable" | "unreachable" | "not-configured";

export type ReleasesStatus =
  "readable" | "no-token" | "not-configured" | "unreachable" | "refused";

export const MINIMUM_FREE_BYTES_FOR_UPDATE = 3 * 1024 ** 3;
export const DATA_DISK_WARNING_BYTES = 10 * 1024 ** 3;
export const SHARE_DISK_WARNING_BYTES = 5 * 1024 ** 3;
export const SHARE_DISK_PROBLEM_BYTES = 1024 ** 3;

export interface ServiceFacts {
  readonly service: string;
  readonly state: string;
  readonly health: string;
  readonly exitCode: number | null;
}

export interface OperationFacts {
  readonly id: string;
  readonly trigger: string;
  readonly state: string;
  readonly failure: string | null;
  readonly finishedAt: string | null;
}

export function serviceState(service: ServiceFacts): CheckState {
  if (service.state === "exited") {
    return service.exitCode === 0 ? "ok" : "problem";
  }
  if (service.state !== "running") {
    return service.state === "created" || service.state === "paused"
      ? "warning"
      : "problem";
  }
  if (service.health === "unhealthy") {
    return "problem";
  }
  return service.health === "starting" ? "warning" : "ok";
}

export function worstOf(states: readonly CheckState[]): CheckState {
  for (const state of ["problem", "warning", "unknown"] as const) {
    if (states.includes(state)) {
      return state;
    }
  }
  return "ok";
}

export function servicesCheck(
  services: readonly ServiceFacts[],
  updater: UpdaterStatus,
): CheckState {
  if (updater !== "reachable") {
    return "unknown";
  }
  return services.length === 0
    ? "problem"
    : worstOf(
        services.map(serviceState).filter((state) => state !== "unknown"),
      );
}

export function backupCheck(hasBackup: boolean, stale: boolean): CheckState {
  return !hasBackup || stale ? "problem" : "ok";
}

export function operationCheck(last: OperationFacts | null): CheckState {
  if (last === null) {
    return "ok";
  }
  switch (last.state) {
    case "failed":
      return "problem";
    case "rolled-back":
    case "not-applied":
      return "warning";
    case "succeeded":
      return last.failure === null ? "ok" : "warning";
    default:
      return "ok";
  }
}

export function dataDiskCheck(freeBytes: number | null): CheckState {
  if (freeBytes === null) {
    return "unknown";
  }
  if (freeBytes < MINIMUM_FREE_BYTES_FOR_UPDATE) {
    return "problem";
  }
  return freeBytes < DATA_DISK_WARNING_BYTES ? "warning" : "ok";
}

export function shareDiskCheck(
  configured: boolean,
  freeBytes: number | null,
): CheckState {
  if (!configured || freeBytes === null) {
    return "unknown";
  }
  if (freeBytes < SHARE_DISK_PROBLEM_BYTES) {
    return "problem";
  }
  return freeBytes < SHARE_DISK_WARNING_BYTES ? "warning" : "ok";
}

export function updaterCheck(status: UpdaterStatus): CheckState {
  return status === "reachable"
    ? "ok"
    : status === "unreachable"
      ? "problem"
      : "unknown";
}

export function releasesCheck(status: ReleasesStatus): CheckState {
  switch (status) {
    case "readable":
      return "ok";
    case "refused":
      return "problem";
    case "not-configured":
      return "unknown";
    default:
      return "warning";
  }
}

export function tokenCheck(daysLeft: number | null): CheckState {
  if (daysLeft === null) {
    return "unknown";
  }
  if (daysLeft < 0) {
    return "problem";
  }
  return daysLeft <= TOKEN_EXPIRY_WARNING_DAYS ? "warning" : "ok";
}

export function registryTokenCheck(
  refused: boolean,
  daysLeft: number | null,
): CheckState {
  return refused ? "problem" : tokenCheck(daysLeft);
}

export function registryTokenRefused(last: OperationFacts | null): boolean {
  return last?.failure === "pull-unauthorized";
}

export function noticeOf<T extends OperationFacts>(
  last: T | null,
  seenOperationId: string | null,
): T | null {
  if (last?.finishedAt == null || last.id === seenOperationId) {
    return null;
  }
  const automatic = last.trigger === "automatic";
  const wentWrong = last.state === "rolled-back" || last.state === "failed";
  return automatic || wentWrong ? last : null;
}
