import { describe, expect, it } from "vitest";
import type { Operation } from "@lifeos/contracts";
import { LEVELS, fixture } from "../../test/fakes.ts";
import { StackFailure } from "./ports.ts";
import { PlanChanged, PlanRefused, UpdaterService } from "./updater-service.ts";

const quiet = () => undefined;

async function installed(
  service: UpdaterService,
  version: string,
  acceptedRestore: string | null = null,
): Promise<Operation> {
  await service.install({ version, trigger: "user", acceptedRestore });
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

describe("installing a newer version", () => {
  it("downloads, backs up, installs the definition, starts, checks, then hands over the updater", async () => {
    const { stack, dependencies } = fixture();
    const service = new UpdaterService(dependencies, "service", quiet);

    const operation = await installed(service, "0.2.1");

    expect(stack.calls).toEqual([
      "pull updater 0.2.1",
      "extract 0.2.1",
      "pull incoming postgres,migrate,api,proxy,backup,updater",
      "level current",
      "backup current 0.2.0>0.2.1",
      "promote",
      "up current postgres,migrate,api,proxy,backup",
      "handover current updater 20261125T140000Z-0a1b",
    ]);
    expect(operation).toMatchObject({
      state: "succeeded",
      fromVersion: "0.2.0",
      toVersion: "0.2.1",
      runningVersion: "0.2.1",
      failure: null,
      backup: { name: "lifeos-2026-11-25T14-01-00Z-pre-update" },
      restored: null,
    });
    expect(stepStates(operation)).toEqual([
      "download:done",
      "back-up:done",
      "install-definition:done",
      "start:done",
      "check-health:done",
      "update-updater:done",
    ]);
    expect(stack.slots).toEqual({
      current: "0.2.1",
      previous: "0.2.0",
      incoming: null,
    });
  });

  it("does not download an updater image already present", async () => {
    const { stack, dependencies } = fixture();
    stack.presentImages.add("0.2.1");
    await installed(
      new UpdaterService(dependencies, "service", quiet),
      "0.2.1",
    );
    expect(stack.calls).not.toContain("pull updater 0.2.1");
  });

  it("never starts the updater itself with the other services", async () => {
    const { stack, dependencies } = fixture();
    await installed(
      new UpdaterService(dependencies, "service", quiet),
      "0.2.1",
    );
    const up = stack.calls.find((call) => call.startsWith("up current"));
    expect(up).not.toContain("updater");
    expect(up).not.toContain("tools");
  });
});

describe("a version that does not become healthy", () => {
  it("is rolled back automatically, and the backup restored when it migrated the database", async () => {
    const { stack, store, dependencies } = fixture();
    stack.unhealthy.add("0.2.1");
    const service = new UpdaterService(dependencies, "service", quiet);

    const operation = await installed(service, "0.2.1");

    expect(operation).toMatchObject({
      state: "rolled-back",
      failure: "unhealthy",
      reason: "The service api keeps stopping (restarting).",
      runningVersion: "0.2.0",
      restored: { name: "lifeos-2026-11-25T14-01-00Z-pre-update" },
      hasLog: true,
    });
    expect(stack.calls.slice(7)).toEqual([
      "put previous back",
      "level current",
      "stop current proxy,api,backup,migrate",
      "restore current lifeos-2026-11-25T14-01-00Z-pre-update",
      "up current postgres,migrate,api,proxy,backup",
      "drop current lifeos_before_20261125140001",
    ]);
    expect(stack.level).toEqual(LEVELS["0.2.0"]);
    expect(stack.slots.current).toBe("0.2.0");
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
    expect(store.logs.get(operation.id)).toContain(
      "api  | Error: the API stopped",
    );
  });

  it("is rolled back without a restore when it did not migrate the database", async () => {
    const { stack, dependencies } = fixture();
    stack.slots.current = "0.2.1";
    stack.level = LEVELS["0.2.1"] ?? stack.level;
    stack.running = "0.2.1";
    stack.unhealthy.add("0.2.2");

    const operation = await installed(
      new UpdaterService(dependencies, "service", quiet),
      "0.2.2",
    );

    expect(operation.state).toBe("rolled-back");
    expect(operation.restored).toBeNull();
    expect(stack.calls.some((call) => call.startsWith("restore"))).toBe(false);
  });

  it("gives up after the time limit and names what was still waiting", async () => {
    const { stack, dependencies } = fixture();
    stack.unhealthy.add("0.2.1");
    const normal = stack.services.bind(stack);
    stack.services = () =>
      stack.running === "0.2.1"
        ? Promise.resolve([
            {
              containerId: "migrate-of-0.2.1",
              service: "migrate",
              state: "exited",
              health: "none",
              exitCode: 0,
            },
            {
              containerId: "api-of-0.2.1",
              service: "api",
              state: "running",
              health: "starting",
              exitCode: null,
            },
            {
              containerId: "proxy-of-0.2.1",
              service: "proxy",
              state: "created",
              health: "none",
              exitCode: null,
            },
          ])
        : normal();
    const operation = await installed(
      new UpdaterService(dependencies, "service", quiet),
      "0.2.1",
    );
    expect(operation.failure).toBe("health-timeout");
    expect(operation.state).toBe("rolled-back");
    expect(operation.reason).toContain("was not healthy within 10 minutes");
  });

  it("records a failed rollback as needing attention", async () => {
    const { stack, dependencies } = fixture();
    stack.unhealthy.add("0.2.1");
    stack.failures.set(
      "restoreBackup",
      new StackFailure("restore-failed", "The restore failed: disk full"),
    );
    const operation = await installed(
      new UpdaterService(dependencies, "service", quiet),
      "0.2.1",
    );
    expect(operation.state).toBe("failed");
    expect(operation.failure).toBe("rollback-failed");
    expect(operation.reason).toContain(
      "Going back to 0.2.0 failed too: The restore failed: disk full",
    );
  });
});

describe("a failure before anything changed", () => {
  it("leaves the installed version running and says the registry token must be renewed", async () => {
    const { stack, dependencies } = fixture();
    stack.failures.set(
      "pullUpdaterImage",
      new StackFailure(
        "pull-unauthorized",
        "The registry refused the download: renew it.",
      ),
    );
    const operation = await installed(
      new UpdaterService(dependencies, "service", quiet),
      "0.2.1",
    );
    expect(operation).toMatchObject({
      state: "not-applied",
      failure: "pull-unauthorized",
      runningVersion: "0.2.0",
    });
    expect(stack.calls).toEqual(["pull updater 0.2.1"]);
    expect(stack.slots.current).toBe("0.2.0");
  });

  it("does not apply a version whose backup failed", async () => {
    const { stack, dependencies } = fixture();
    stack.failures.set(
      "preUpdateBackup",
      new Error("pg_dump: connection refused"),
    );
    const operation = await installed(
      new UpdaterService(dependencies, "service", quiet),
      "0.2.1",
    );
    expect(operation.state).toBe("not-applied");
    expect(operation.failure).toBe("backup-failed");
    expect(stack.calls).not.toContain("promote");
  });
});

describe("going back to an older version", () => {
  it("restores the backup taken when it was left, after a warning, and drops the database kept aside once healthy", async () => {
    const { stack, dependencies } = fixture();
    const service = new UpdaterService(dependencies, "service", quiet);
    const update = await installed(service, "0.2.1");
    stack.calls.length = 0;

    const plan = await service.plan("0.2.0");
    expect(plan).toMatchObject({
      direction: "downgrade",
      refusal: null,
      restore: update.backup,
    });

    const operation = await installed(
      service,
      "0.2.0",
      update.backup?.name ?? null,
    );

    expect(operation.state).toBe("succeeded");
    expect(operation.restored).toEqual(update.backup);
    expect(stack.calls).toEqual([
      "level current",
      "level current",
      "pull updater 0.2.0",
      "extract 0.2.0",
      "pull incoming postgres,migrate,api,proxy,backup,updater",
      "level current",
      "backup current 0.2.1>0.2.0",
      "stop current proxy,api,backup,migrate",
      `restore current ${update.backup?.name ?? ""}`,
      "promote",
      "up current postgres,migrate,api,proxy,backup",
      "drop current lifeos_before_20261125140001",
      expect.stringMatching(/^handover current updater /),
    ]);
    expect(stack.level).toEqual(LEVELS["0.2.0"]);
  });

  it("refuses a confirmation that names another backup than the plan", async () => {
    const { stack, dependencies } = fixture();
    const service = new UpdaterService(dependencies, "service", quiet);
    await installed(service, "0.2.1");
    stack.calls.length = 0;

    await expect(
      service.install({
        version: "0.2.0",
        trigger: "user",
        acceptedRestore: "lifeos-2026-11-25T02-30-00Z-daily",
      }),
    ).rejects.toBeInstanceOf(PlanChanged);
    await expect(
      service.install({
        version: "0.2.0",
        trigger: "user",
        acceptedRestore: null,
      }),
    ).rejects.toBeInstanceOf(PlanChanged);
    expect(stack.calls.filter((call) => call.startsWith("restore"))).toEqual(
      [],
    );
  });

  it("refuses a restore on an update that needs none", async () => {
    const { stack, dependencies } = fixture();
    const service = new UpdaterService(dependencies, "service", quiet);
    await expect(
      service.install({
        version: "0.2.1",
        trigger: "user",
        acceptedRestore: "lifeos-2026-11-25T14-01-00Z-pre-update",
      }),
    ).rejects.toBeInstanceOf(PlanChanged);
    expect(stack.calls).toEqual([]);
  });

  it("refuses 0.1.0, which has no updater", async () => {
    const { dependencies } = fixture();
    const service = new UpdaterService(dependencies, "service", quiet);
    await expect(
      service.install({
        version: "0.1.0",
        trigger: "user",
        acceptedRestore: null,
      }),
    ).rejects.toMatchObject({ refusal: { code: "no-updater" } });
  });
});

describe("one operation at a time", () => {
  it("refuses a second request while one runs, then accepts again", async () => {
    const { stack, dependencies } = fixture();
    stack.unhealthy.add("0.2.1");
    const service = new UpdaterService(dependencies, "service", quiet);

    await service.install({
      version: "0.2.1",
      trigger: "user",
      acceptedRestore: null,
    });
    await expect(
      service.install({
        version: "0.2.2",
        trigger: "user",
        acceptedRestore: null,
      }),
    ).rejects.toMatchObject({ refusal: { code: "busy" } });
    await service.settled;
    stack.unhealthy.clear();
    expect((await installed(service, "0.2.1")).state).toBe("succeeded");
  });

  it("refuses an install under 3 GB free", async () => {
    const setup = fixture();
    setup.freeBytes = 2 * 1024 ** 3;
    const service = new UpdaterService(setup.dependencies, "service", quiet);
    await expect(
      service.install({
        version: "0.2.1",
        trigger: "user",
        acceptedRestore: null,
      }),
    ).rejects.toBeInstanceOf(PlanRefused);
    expect(setup.stack.calls).toEqual([]);
  });
});

describe("the handover of the updater", () => {
  it("records that the updater stayed at its version when the new one is not healthy", async () => {
    const { stack, dependencies } = fixture();
    stack.healthyUpdaters.delete("0.2.1");
    const operation = await installed(
      new UpdaterService(dependencies, "service", quiet),
      "0.2.1",
    );
    expect(operation.state).toBe("succeeded");
    expect(operation.failure).toBe("handover-failed");
    expect(operation.reason).toContain(
      "the updater stayed at its previous version",
    );
    expect(operation.steps.at(-1)).toMatchObject({
      key: "update-updater",
      state: "failed",
    });
  });

  it("starts the previous updater again when the new one does not become healthy", async () => {
    const { stack, store, dependencies } = fixture();
    stack.healthyUpdaters.delete("0.2.1");
    const old = new UpdaterService(dependencies, "service", quiet);
    await old.install({
      version: "0.2.1",
      trigger: "user",
      acceptedRestore: null,
    });
    for (
      let tries = 0;
      tries < 100 && store.stored?.progress.handoverStarted !== true;
      tries += 1
    ) {
      await Promise.resolve();
    }
    const helper = new UpdaterService(
      fixtureWith(dependencies, "0.2.1"),
      "service",
      quiet,
    );
    const operationId = store.stored?.operation.id ?? "";
    store.handover = null;
    stack.calls.length = 0;

    expect(await helper.handover(operationId)).toBe(false);

    expect(stack.calls.filter((call) => call.startsWith("up updater"))).toEqual(
      ["up updater current updater", "up updater previous updater"],
    );
    expect(stack.updaterRunning).toBe("0.2.0");
    expect(store.handover).toMatchObject({ operationId, ok: false });
    await old.settled;
  });

  it("lets a recovered updater end a handover that succeeded", async () => {
    const { stack, store, dependencies } = fixture("0.2.1");
    const first = new UpdaterService(dependencies, "service", quiet);
    await first.install({
      version: "0.2.1",
      trigger: "user",
      acceptedRestore: null,
    });
    await first.settled;
    expect(store.finished[0]?.state).toBe("succeeded");
    expect(stack.slots.current).toBe("0.2.1");
  });
});

describe("after a restart in the middle of an operation", () => {
  it("checks the new version again and finishes when it is healthy", async () => {
    const { stack, store, dependencies } = fixture("0.2.1");
    const before = new UpdaterService(dependencies, "service", quiet);
    stack.failures.set("up", new Error("interrupted"));
    await before.install({
      version: "0.2.1",
      trigger: "user",
      acceptedRestore: null,
    });
    await before.settled;
    const saved = store.saves.find(
      (stored) => stored.progress.definitionSwapped,
    );
    if (saved === undefined) {
      throw new Error("the definition was never swapped");
    }
    store.finished.length = 0;
    store.stored = saved;
    stack.failures.clear();
    stack.slots.current = "0.2.1";
    stack.slots.previous = "0.2.0";

    const after = new UpdaterService(dependencies, "service", quiet);
    await after.recover();
    await after.settled;

    expect(store.finished[0]).toMatchObject({
      state: "succeeded",
      runningVersion: "0.2.1",
    });
  });

  it("marks an operation stopped before the definition changed as not applied", async () => {
    const { stack, store, dependencies } = fixture();
    stack.failures.set("preUpdateBackup", new Error("stopped"));
    const before = new UpdaterService(dependencies, "service", quiet);
    await before.install({
      version: "0.2.1",
      trigger: "user",
      acceptedRestore: null,
    });
    await before.settled;
    const saved = store.saves[1];
    if (saved === undefined) {
      throw new Error("nothing saved");
    }
    store.finished.length = 0;
    store.stored = saved;
    stack.failures.clear();

    const after = new UpdaterService(dependencies, "service", quiet);
    await after.recover();
    await after.settled;

    expect(store.finished[0]).toMatchObject({
      state: "not-applied",
      failure: "interrupted",
      runningVersion: "0.2.0",
    });
  });
});

describe("the first install of the updater", () => {
  it("backs up with the tools of the new version and starts the updater service itself", async () => {
    const { stack, store, dependencies } = fixture("0.2.0");
    stack.slots.current = "0.1.0";
    stack.running = "0.1.0";
    stack.level = LEVELS["0.1.0"] ?? stack.level;
    const service = new UpdaterService(dependencies, "command-line", quiet);
    const openWhenTheServiceStarts: unknown[] = [];
    const upUpdater = stack.upUpdater.bind(stack);
    stack.upUpdater = (slot, updater) => {
      openWhenTheServiceStarts.push(store.stored);
      return upUpdater(slot, updater);
    };

    const operation = await service.installFromCommandLine("0.2.0", null);

    expect(openWhenTheServiceStarts).toEqual([null]);
    expect(store.finished.map((each) => each.id)).toEqual([operation.id]);
    expect(operation.steps.at(-1)).toMatchObject({
      key: "update-updater",
      state: "done",
    });

    expect(operation).toMatchObject({
      state: "succeeded",
      trigger: "command-line",
      fromVersion: "0.1.0",
      toVersion: "0.2.0",
    });
    expect(stack.calls).toEqual([
      "pull updater 0.2.0",
      "extract 0.2.0",
      "pull incoming postgres,migrate,api,proxy,backup,updater",
      "level incoming",
      "backup incoming 0.1.0>0.2.0",
      "promote",
      "up current postgres,migrate,api,proxy,backup",
      "up updater current updater",
    ]);
  });

  it("goes back to 0.1.0 with the tools of the new version when 0.2.0 fails", async () => {
    const { stack, dependencies } = fixture("0.2.0");
    stack.slots.current = "0.1.0";
    stack.running = "0.1.0";
    stack.level = { latest: "m16", applied: 16 };
    stack.unhealthy.add("0.2.0");

    const operation = await new UpdaterService(
      dependencies,
      "command-line",
      quiet,
    ).installFromCommandLine("0.2.0", null);

    expect(operation.state).toBe("rolled-back");
    expect(stack.calls.slice(7)).toEqual([
      "put previous back",
      "level incoming",
      "stop current proxy,api,backup,migrate",
      "restore incoming lifeos-2026-11-25T14-01-00Z-pre-update",
      "up current postgres,migrate,api,proxy,backup",
      "drop incoming lifeos_before_20261125140001",
    ]);
    expect(stack.slots.current).toBe("0.1.0");
  });
});

function fixtureWith(
  dependencies: ReturnType<typeof fixture>["dependencies"],
  updaterVersion: string,
): ReturnType<typeof fixture>["dependencies"] {
  return { ...dependencies, updaterVersion };
}
