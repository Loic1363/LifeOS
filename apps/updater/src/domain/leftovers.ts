import type { ServiceState } from "@lifeos/contracts";

export interface ObservedService extends ServiceState {
  readonly containerId: string | null;
}

export type Leftovers = ReadonlyMap<string, string>;

function markOf(service: ObservedService): string {
  return [
    service.containerId ?? "",
    service.state,
    service.exitCode === null ? "" : String(service.exitCode),
  ].join("|");
}

export function leftoversOf(services: readonly ObservedService[]): Leftovers {
  return new Map(services.map((service) => [service.service, markOf(service)]));
}

export function startedAgain(
  leftovers: Leftovers,
  services: readonly ObservedService[],
  alreadyStarted: ReadonlySet<string>,
): Set<string> {
  const started = new Set(alreadyStarted);
  for (const service of services) {
    if (leftovers.get(service.service) !== markOf(service)) {
      started.add(service.service);
    }
  }
  return started;
}

export function onlyStartedAgain(
  services: readonly ObservedService[],
  started: ReadonlySet<string>,
): ObservedService[] {
  return services.filter((service) => started.has(service.service));
}

export function withoutContainer(service: ObservedService): ServiceState {
  return {
    service: service.service,
    state: service.state,
    health: service.health,
    exitCode: service.exitCode,
  };
}
