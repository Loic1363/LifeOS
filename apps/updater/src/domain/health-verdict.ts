import type { FailureCode, ServiceState } from "@lifeos/contracts";
import type { StackManifest } from "./stack-manifest.ts";

export const HEALTH_LIMIT_MS = 10 * 60 * 1000;
export const PULL_LIMIT_MS = 30 * 60 * 1000;
export const HEALTH_POLL_MS = 3000;
export const STOPPED_POLLS_BEFORE_FAILURE = 3;

const STOPPED_STATES = new Set(["exited", "dead", "restarting"]);

export interface HealthObservation {
  readonly services: readonly ServiceState[];
  readonly apiVersion: string | null;
}

export type StoppedPolls = Readonly<Record<string, number>>;

export type HealthVerdict =
  | { readonly kind: "healthy" }
  | { readonly kind: "waiting"; readonly stoppedPolls: StoppedPolls }
  | {
      readonly kind: "failed";
      readonly failure: FailureCode;
      readonly reason: string;
    };

function serviceNamed(
  services: readonly ServiceState[],
  name: string,
): ServiceState | null {
  return services.find((service) => service.service === name) ?? null;
}

export function healthVerdict(
  manifest: StackManifest,
  expectedVersion: string,
  observation: HealthObservation,
  stoppedPolls: StoppedPolls,
): HealthVerdict {
  for (const name of manifest.completes) {
    const service = serviceNamed(observation.services, name);
    if (
      service?.state === "exited" &&
      service.exitCode !== null &&
      service.exitCode !== 0
    ) {
      return {
        kind: "failed",
        failure: "migration-failed",
        reason: `The service ${name} ended with the exit code ${String(service.exitCode)}.`,
      };
    }
  }
  const nextPolls: Record<string, number> = {};
  for (const name of manifest.healthChecked) {
    const service = serviceNamed(observation.services, name);
    const stopped = service !== null && STOPPED_STATES.has(service.state);
    nextPolls[name] = stopped ? (stoppedPolls[name] ?? 0) + 1 : 0;
    if ((nextPolls[name] ?? 0) >= STOPPED_POLLS_BEFORE_FAILURE) {
      return {
        kind: "failed",
        failure: "unhealthy",
        reason: `The service ${name} keeps stopping (${service?.state ?? "unknown"}).`,
      };
    }
  }
  const completed = manifest.completes.every((name) => {
    const service = serviceNamed(observation.services, name);
    return service?.state === "exited" && service.exitCode === 0;
  });
  const healthy = manifest.healthChecked.every((name) => {
    const service = serviceNamed(observation.services, name);
    return service?.state === "running" && service.health === "healthy";
  });
  if (completed && healthy && observation.apiVersion === expectedVersion) {
    return { kind: "healthy" };
  }
  return { kind: "waiting", stoppedPolls: nextPolls };
}

export function notHealthyReason(
  manifest: StackManifest,
  observation: HealthObservation,
): string | null {
  const sick = manifest.healthChecked
    .map((name) => ({
      name,
      service: serviceNamed(observation.services, name),
    }))
    .filter(
      ({ service }) =>
        service?.state !== "running" || service.health !== "healthy",
    )
    .map(({ name, service }) =>
      service === null
        ? `${name} (not created)`
        : `${name} (${service.state}${service.health === "none" ? "" : `, ${service.health}`})`,
    );
  if (sick.length === 0) {
    return null;
  }
  return sick.length === 1
    ? `The service ${sick.join("")} did not become healthy.`
    : `The services ${sick.join(", ")} did not become healthy.`;
}

export function timeoutReason(
  manifest: StackManifest,
  expectedVersion: string,
  observation: HealthObservation | null,
): string {
  const waiting = [...manifest.completes, ...manifest.healthChecked]
    .map((name) => {
      const service =
        observation === null ? null : serviceNamed(observation.services, name);
      return service === null
        ? `${name} not found`
        : `${name} ${service.state}${service.health === "none" ? "" : `, ${service.health}`}`;
    })
    .join("; ");
  const version =
    observation?.apiVersion === expectedVersion
      ? ""
      : ` The API answered version ${observation?.apiVersion ?? "nothing"} instead of ${expectedVersion}.`;
  return `Version ${expectedVersion} was not healthy within ${String(HEALTH_LIMIT_MS / 60000)} minutes: ${waiting}.${version}`;
}

const UNAUTHORIZED_PATTERN =
  /unauthorized|authentication required|denied|no basic auth credentials|403 forbidden/i;

export function pullFailureOf(errorText: string): FailureCode {
  return UNAUTHORIZED_PATTERN.test(errorText)
    ? "pull-unauthorized"
    : "pull-failed";
}

export const REGISTRY_TOKEN_RENEWAL =
  'The registry refused the download: the registry token on the server must be renewed (docs/operations/raspberry-pi.md, "The registry token").';
