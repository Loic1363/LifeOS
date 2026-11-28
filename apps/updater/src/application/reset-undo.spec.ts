import { describe, expect, it } from "vitest";
import type { Operation } from "@lifeos/contracts";
import { LEVELS, fixture } from "../../test/fakes.ts";
import { StackFailure } from "./ports.ts";
import {
  BackupRefused,
  ResetUndoRefused,
  UpdaterService,
} from "./updater-service.ts";

const quiet = () => undefined;
const PRE_RESET = "lifeos-2026-11-25T13-00-00Z-pre-reset";

function stepStates(operation: Operation): string[] {
  return operation.steps.map((step) => `${step.key}:${step.state}`);
}

async function undone(service: UpdaterService): Promise<Operation> {
  await service.undoReset();
  await service.settled;
  const [last] = await service.history();
  if (last === undefined) {
    throw new Error("no operation recorded");
  }
  return last;
}

describe("the backup before a reset", () => {
  it("is taken with the tools of the installed version and kept on the shelf", async () => {
    const { stack, dependencies } = fixture();
    const service = new UpdaterService(dependencies, "service", quiet);

    const backup = await service.takePreResetBackup();

    expect(backup).toEqual({
      name: PRE_RESET,
      createdAt: "2026-11-25T13:00:00.000Z",
    });
    expect(stack.calls).toEqual(["backup before reset current"]);
    expect(stack.running).toBe("0.2.0");
  });

  it("is refused during an update, and an update is refused during it", async () => {
    const { stack, dependencies } = fixture();
    const service = new UpdaterService(dependencies, "service", quiet);
    await service.install({
      version: "0.2.1",
      trigger: "user",
      acceptedRestore: null,
    });

    await expect(service.takePreResetBackup()).rejects.toMatchObject({
      code: "busy",
    });
    await service.settled;

    let release: () => void = () => undefined;
    const take = stack.preResetBackup.bind(stack);
    stack.preResetBackup = async (slot) => {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      return take(slot);
    };
    const backing = service.takePreResetBackup();
    await new Promise((resolve) => setImmediate(resolve));

    await expect(
      service.install({
        version: "0.2.2",
        trigger: "user",
        acceptedRestore: null,
      }),
    ).rejects.toMatchObject({ refusal: { code: "busy" } });
    release();
    await expect(backing).resolves.toMatchObject({ name: PRE_RESET });
  });

  it("says why when the backup fails, and leaves the updater free", async () => {
    const { stack, dependencies } = fixture();
    const service = new UpdaterService(dependencies, "service", quiet);
    stack.failures.set(
      "preResetBackup",
      new StackFailure("backup-failed", "The disk is full."),
    );

    await expect(service.takePreResetBackup()).rejects.toBeInstanceOf(
      BackupRefused,
    );
    stack.failures.clear();

    await expect(service.takePreResetBackup()).resolves.toMatchObject({
      name: PRE_RESET,
    });
  });
});

describe("undoing a reset", () => {
  it("stops LifeOS, restores the most recent backup taken before a reset, starts and checks, then drops the database kept aside", async () => {
    const { stack, dependencies } = fixture();
    const service = new UpdaterService(dependencies, "service", quiet);
    await service.takePreResetBackup();
    stack.calls.length = 0;

    const operation = await undone(service);

    expect(stack.calls).toEqual([
      "level current",
      "stop current proxy,api,backup,migrate",
      `restore current ${PRE_RESET}`,
      "up current postgres,migrate,api,proxy,backup",
      "drop current lifeos_before_20261125140001",
    ]);
    expect(operation).toMatchObject({
      direction: "restore",
      trigger: "user",
      state: "succeeded",
      fromVersion: "0.2.0",
      toVersion: "0.2.0",
      runningVersion: "0.2.0",
      failure: null,
      backup: null,
      restored: { name: PRE_RESET },
    });
    expect(stepStates(operation)).toEqual([
      "stop:done",
      "restore-backup:done",
      "start:done",
      "check-health:done",
      "drop-replaced-database:done",
    ]);
    expect(stack.slots.current).toBe("0.2.0");
  });

  it("never restores a backup of another kind, even a more recent one", async () => {
    const { stack, dependencies } = fixture();
    const service = new UpdaterService(dependencies, "service", quiet);
    await service.takePreResetBackup();
    await service.install({
      version: "0.2.1",
      trigger: "user",
      acceptedRestore: null,
    });
    await service.settled;
    stack.calls.length = 0;

    const operation = await undone(service);

    expect(operation.restored?.name).toBe(PRE_RESET);
    expect(stack.calls.filter((call) => call.startsWith("restore"))).toEqual([
      `restore current ${PRE_RESET}`,
    ]);
    expect(operation.runningVersion).toBe("0.2.1");
  });

  it("is refused without a backup taken before a reset", async () => {
    const { stack, dependencies } = fixture();
    const service = new UpdaterService(dependencies, "service", quiet);

    await expect(service.undoReset()).rejects.toBeInstanceOf(ResetUndoRefused);
    await expect(service.resetUndoPlan()).resolves.toMatchObject({
      backup: null,
      refusal: { code: "no-backup" },
    });
    expect(stack.calls.filter((call) => call.startsWith("stop"))).toEqual([]);
  });

  it("is refused once the backup is older than seven days", async () => {
    const { stack, clock, dependencies } = fixture();
    const service = new UpdaterService(dependencies, "service", quiet);
    await service.takePreResetBackup();
    clock.advance(8 * 86_400_000);

    await expect(service.undoReset()).rejects.toMatchObject({
      refusal: { code: "too-old" },
    });
    expect(stack.running).toBe("0.2.0");
  });

  it("is refused when the backup comes from a newer version than the installed one", async () => {
    const { stack, dependencies } = fixture();
    const service = new UpdaterService(dependencies, "service", quiet);
    stack.level = LEVELS["0.2.3"] ?? stack.level;
    await service.takePreResetBackup();
    stack.level = LEVELS["0.2.0"] ?? stack.level;

    await expect(service.undoReset()).rejects.toMatchObject({
      refusal: { code: "newer-database" },
    });
  });

  it("is refused during an update, and refuses an update while it runs", async () => {
    const { dependencies } = fixture();
    const service = new UpdaterService(dependencies, "service", quiet);
    await service.takePreResetBackup();
    await service.install({
      version: "0.2.1",
      trigger: "user",
      acceptedRestore: null,
    });

    await expect(service.undoReset()).rejects.toMatchObject({
      refusal: { code: "busy" },
    });
    await service.settled;

    await service.undoReset();
    await expect(
      service.install({
        version: "0.2.2",
        trigger: "user",
        acceptedRestore: null,
      }),
    ).rejects.toMatchObject({ refusal: { code: "busy" } });
    await service.settled;
  });

  it("starts LifeOS again unchanged when the restore fails", async () => {
    const { stack, store, dependencies } = fixture();
    const service = new UpdaterService(dependencies, "service", quiet);
    await service.takePreResetBackup();
    stack.failures.set(
      "restoreBackup",
      new StackFailure("restore-failed", "The row counts differ."),
    );

    const operation = await undone(service);

    expect(operation).toMatchObject({
      state: "not-applied",
      failure: "restore-failed",
      reason: "The row counts differ.",
      restored: null,
      runningVersion: "0.2.0",
    });
    expect(stepStates(operation)).toEqual([
      "stop:done",
      "restore-backup:failed",
      "start:skipped",
      "check-health:skipped",
      "drop-replaced-database:skipped",
      "rollback-start:done",
      "rollback-health:done",
    ]);
    expect(stack.running).toBe("0.2.0");
    expect(store.logs.get(operation.id)).toContain("The row counts differ.");
  });

  it("ends as failed and keeps the database aside when LifeOS is not healthy after the restore", async () => {
    const { stack, dependencies } = fixture();
    const service = new UpdaterService(dependencies, "service", quiet);
    await service.takePreResetBackup();
    stack.unhealthy.add("0.2.0");

    const operation = await undone(service);

    expect(operation).toMatchObject({
      state: "failed",
      restored: { name: PRE_RESET },
    });
    expect(operation.reason).toContain(
      "The data from before the restore is kept in the database lifeos_before_20261125140001.",
    );
    expect(stack.calls.filter((call) => call.startsWith("drop"))).toEqual([]);
  });

  it("starts LifeOS again when the updater was stopped before the restore ended", async () => {
    const { stack, store, dependencies } = fixture();
    const first = new UpdaterService(dependencies, "service", quiet);
    await first.takePreResetBackup();
    stack.failures.set("restoreBackup", new Error("the updater was killed"));
    const saves = store.save.bind(store);
    let halted = false;
    store.save = async (stored) => {
      await saves(stored);
      if (
        !halted &&
        stored.operation.steps.some(
          (step) => step.key === "restore-backup" && step.state === "running",
        )
      ) {
        halted = true;
        throw new Error("halt");
      }
    };
    await first.undoReset();
    await first.settled;
    store.save = saves;
    stack.failures.clear();
    const kept = store.saves.find((stored) =>
      stored.operation.steps.some(
        (step) => step.key === "restore-backup" && step.state === "running",
      ),
    );
    store.stored = kept ?? null;
    store.finished.length = 0;
    stack.running = null;

    const second = new UpdaterService(dependencies, "service", quiet);
    await second.recover();
    await second.settled;
    const [operation] = await second.history();

    expect(operation).toMatchObject({
      direction: "restore",
      state: "not-applied",
      failure: "interrupted",
      restored: null,
    });
    expect(stack.running).toBe("0.2.0");
  });

  it("finishes the start when the updater was stopped after the restore", async () => {
    const { stack, store, dependencies } = fixture();
    const first = new UpdaterService(dependencies, "service", quiet);
    await first.takePreResetBackup();
    await first.undoReset();
    await first.settled;
    const afterRestore = store.saves.find(
      (stored) =>
        stored.operation.restored !== null &&
        stored.operation.steps.some(
          (step) => step.key === "restore-backup" && step.state === "running",
        ),
    );
    store.stored = afterRestore ?? null;
    store.finished.length = 0;
    stack.running = null;
    stack.calls.length = 0;

    const second = new UpdaterService(dependencies, "service", quiet);
    await second.recover();
    await second.settled;
    const [operation] = await second.history();

    expect(operation).toMatchObject({
      state: "succeeded",
      restored: { name: PRE_RESET },
    });
    expect(stack.calls).toEqual([
      "up current postgres,migrate,api,proxy,backup",
      "drop current lifeos_before_20261125140001",
    ]);
  });
});
