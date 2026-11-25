import type { CheckState, ServiceState } from "@lifeos/contracts";

export function serviceState(service: ServiceState): CheckState {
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
