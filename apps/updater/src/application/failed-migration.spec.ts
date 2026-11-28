import { describe, expect, it } from "vitest";
import type { Operation } from "@lifeos/contracts";
import { LEVELS, fixture } from "../../test/fakes.ts";
import { UpdaterService } from "./updater-service.ts";

const quiet = () => undefined;
const POLLS_THAT_STILL_SEE_THE_OLD_CONTAINERS = 5;

async function installed(
  service: UpdaterService,
  version: string,
): Promise<Operation> {
  await service.install({ version, trigger: "user", acceptedRestore: null });
  await service.settled;
  const [last] = await service.history();
  if (last === undefined) {
    throw new Error("no operation recorded");
  }
  return last;
}

function stepStates(operation: Operation): string[] {
  return operation.steps.map((step) => `${step.key}:${step.state}`);
}

describe("a version whose migration fails", () => {
  it("is rolled back while the failed migrate container of the attempt is still there", async () => {
    const { stack, dependencies } = fixture();
    stack.failingMigrate.add("0.2.1");
    stack.leftoverObservations = POLLS_THAT_STILL_SEE_THE_OLD_CONTAINERS;

    const operation = await installed(
      new UpdaterService(dependencies, "service", quiet),
      "0.2.1",
    );

    expect(operation).toMatchObject({
      state: "rolled-back",
      failure: "migration-failed",
      reason: "The service migrate ended with the exit code 1.",
      runningVersion: "0.2.0",
      restored: { name: "lifeos-2026-11-25T14-01-00Z-pre-update" },
    });
    expect(stepStates(operation)).toEqual([
      "download:done",
      "back-up:done",
      "install-definition:done",
      "start:failed",
      "check-health:skipped",
      "update-updater:skipped",
      "rollback-definition:done",
      "rollback-stop:done",
      "rollback-restore:done",
      "rollback-start:done",
      "rollback-health:done",
      "rollback-drop-replaced-database:done",
    ]);
    expect(stack.level).toEqual(LEVELS["0.2.0"]);
    expect(stack.slots.current).toBe("0.2.0");
  });

  it("restores the backup although a failed migration leaves the migration level as it was", async () => {
    const { stack, dependencies } = fixture();
    stack.failingMigrate.add("0.2.1");

    await installed(
      new UpdaterService(dependencies, "service", quiet),
      "0.2.1",
    );

    expect(stack.calls.slice(7)).toEqual([
      "put previous back",
      "level current",
      "stop current proxy,api,backup,migrate",
      "restore current lifeos-2026-11-25T14-01-00Z-pre-update",
      "up current postgres,migrate,api,proxy,backup",
      "drop current lifeos_before_20261125140001",
    ]);
  });

  it("ends the rollback with migrate completed and api and proxy of the previous version healthy", async () => {
    const { stack, dependencies } = fixture();
    stack.failingMigrate.add("0.2.1");
    stack.leftoverObservations = POLLS_THAT_STILL_SEE_THE_OLD_CONTAINERS;

    await installed(
      new UpdaterService(dependencies, "service", quiet),
      "0.2.1",
    );

    expect(stack.answeringVersion()).toBe("0.2.0");
    const services = await stack.services();
    expect(
      services
        .filter((service) => service.service !== "updater")
        .map((service) => [
          service.service,
          service.state,
          service.health,
          service.exitCode,
        ]),
    ).toEqual([
      ["migrate", "exited", "none", 0],
      ["api", "running", "healthy", null],
      ["proxy", "running", "healthy", null],
    ]);
    const starts = stack.calls.filter((call) => call.startsWith("up current"));
    expect(starts).toHaveLength(2);
  });

  it("is also rolled back when the failed container is replaced at once", async () => {
    const { stack, dependencies } = fixture();
    stack.failingMigrate.add("0.2.1");

    const operation = await installed(
      new UpdaterService(dependencies, "service", quiet),
      "0.2.1",
    );

    expect(operation.state).toBe("rolled-back");
    expect(operation.failure).toBe("migration-failed");
    expect(stack.answeringVersion()).toBe("0.2.0");
  });

  it("needs attention, with the reason, when the migration of the previous version fails too once it ran again", async () => {
    const { stack, dependencies } = fixture();
    stack.failingMigrate.add("0.2.1");
    stack.failingMigrate.add("0.2.0");
    stack.leftoverObservations = POLLS_THAT_STILL_SEE_THE_OLD_CONTAINERS;

    const operation = await installed(
      new UpdaterService(dependencies, "service", quiet),
      "0.2.1",
    );

    expect(operation.state).toBe("failed");
    expect(operation.failure).toBe("rollback-failed");
    expect(operation.reason).toBe(
      "The service migrate ended with the exit code 1. Going back to 0.2.0 failed too: The service migrate ended with the exit code 1.",
    );
    expect(stepStates(operation)).toContain("rollback-start:failed");
  });
});

describe("a rollback while containers of the failed attempt are still there", () => {
  it("is not stopped by the api container of the attempt that keeps restarting", async () => {
    const { stack, dependencies } = fixture();
    stack.unhealthy.add("0.2.1");
    stack.leftoverObservations = POLLS_THAT_STILL_SEE_THE_OLD_CONTAINERS;

    const operation = await installed(
      new UpdaterService(dependencies, "service", quiet),
      "0.2.1",
    );

    expect(operation).toMatchObject({
      state: "rolled-back",
      failure: "unhealthy",
      reason: "The service api keeps stopping (restarting).",
      runningVersion: "0.2.0",
    });
    expect(stack.answeringVersion()).toBe("0.2.0");
  });

  it("does not take the healthy containers of the version before for the new version", async () => {
    const { stack, dependencies } = fixture();
    stack.leftoverObservations = POLLS_THAT_STILL_SEE_THE_OLD_CONTAINERS;

    const operation = await installed(
      new UpdaterService(dependencies, "service", quiet),
      "0.2.1",
    );

    expect(operation.state).toBe("succeeded");
    expect(operation.runningVersion).toBe("0.2.1");
    expect(stack.answeringVersion()).toBe("0.2.1");
  });
});
