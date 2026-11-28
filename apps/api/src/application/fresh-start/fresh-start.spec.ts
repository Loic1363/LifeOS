import { describe, expect, it } from "vitest";
import { FakeFreshStartRepository } from "../../../test/fake-fresh-start-repository.js";
import { FakeUpdaterClient, operation } from "../../../test/fake-updates.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import {
  formatCalendarDate,
  unsafeCalendarDate,
} from "../../domain/calendar/calendar-date.js";
import type { ClientDevice } from "../../domain/files/client-device.js";
import { InvalidInputError } from "../invalid-input-error.js";
import {
  MilestonesRunner,
  NO_RUN_ADDITIONS,
} from "../milestones/milestones-runner.js";
import {
  UpdaterRefusedError,
  UpdaterUnavailableError,
} from "../updates/updates-ports.js";
import { GetFreshStart } from "./get-fresh-start.js";
import { MaintenanceGate } from "./maintenance-gate.js";
import {
  RESET_DURING_UPDATE_MESSAGE,
  RESET_NEEDS_UPDATER_MESSAGE,
  ResetStatistics,
} from "./reset-statistics.js";
import { UndoReset } from "./undo-reset.js";

const NOW = new Date("2026-11-27T21:10:04.000Z");
const DEVICE: ClientDevice = { address: "192.168.1.20", loopback: false };
const PASSWORD = "correct horse battery";
const ALL = ["drinks", "outings", "gym", "daily", "milestones"] as const;

class WrongPassword extends Error {}

function setup(options: { configured?: boolean } = {}) {
  const events: string[] = [];
  const repository = new FakeFreshStartRepository();
  const updater = new FakeUpdaterClient(options.configured ?? true);
  const clock = new FixedClock(NOW);
  const gate = new MaintenanceGate();
  const passwords = {
    confirm: (_device: ClientDevice, password: string) => {
      events.push("password");
      return password === PASSWORD
        ? Promise.resolve()
        : Promise.reject(new WrongPassword());
    },
  };
  const takeBackup = updater.takePreResetBackup.bind(updater);
  updater.takePreResetBackup = () => {
    events.push("backup");
    return takeBackup();
  };
  const resetRows = repository.reset.bind(repository);
  repository.reset = (plan) => {
    events.push("transaction");
    return resetRows(plan);
  };
  const engine = {
    exclusively: async <T>(work: () => Promise<T>): Promise<T> => {
      events.push("engine held");
      try {
        return await work();
      } finally {
        events.push("engine released");
      }
    },
  };
  repository.weights = [
    { date: unsafeCalendarDate(2026, 11, 20), weightKg: 101 },
  ];
  return {
    events,
    repository,
    updater,
    clock,
    gate,
    reset: new ResetStatistics(
      repository,
      updater,
      passwords,
      gate,
      engine,
      clock,
    ),
    undo: new UndoReset(repository, updater, passwords, gate, clock),
    overview: new GetFreshStart(repository, updater, clock),
  };
}

const REQUEST = { categories: ALL, todayWeightKg: 99.4, password: PASSWORD };

describe("ResetStatistics", () => {
  it("checks the password, holds the engine, takes the backup, then changes the data", async () => {
    const { reset, events, repository } = setup();

    const record = await reset.execute(DEVICE, REQUEST);

    expect(events).toEqual([
      "password",
      "engine held",
      "backup",
      "transaction",
      "engine released",
    ]);
    expect(record).toMatchObject({
      performedAt: NOW,
      categories: ALL,
      backup: {
        name: "lifeos-2026-11-27T21-10-00Z-pre-reset",
        createdAt: new Date("2026-11-27T21:10:00.000Z"),
      },
      todayWeightKg: 99.4,
      estimatedDays: 6,
    });
    expect(formatCalendarDate(record.startDate)).toBe("2026-11-27");
    expect(repository.plans[0]?.estimates).toHaveLength(6);
  });

  it("starts on the log day: before 05:00 it is still the day before", async () => {
    const { reset, clock } = setup();
    clock.moveTo(new Date("2026-11-28T02:30:00.000Z"));

    const record = await reset.execute(DEVICE, REQUEST);

    expect(formatCalendarDate(record.startDate)).toBe("2026-11-27");
  });

  it("estimates nothing when no weight was ever recorded", async () => {
    const { reset, repository } = setup();
    repository.weights = [];

    const record = await reset.execute(DEVICE, REQUEST);

    expect(record.estimatedDays).toBe(0);
    expect(repository.plans[0]?.todayWeightKg).toBe(99.4);
  });

  it("is refused without an updater, before the password is even asked", async () => {
    const { reset, events } = setup({ configured: false });

    await expect(reset.execute(DEVICE, REQUEST)).rejects.toMatchObject({
      refusal: "updater_unavailable",
      message: RESET_NEEDS_UPDATER_MESSAGE,
    });
    expect(events).toEqual([]);
  });

  it("is refused with a wrong password: no backup, nothing changed", async () => {
    const { reset, events, updater, repository } = setup();

    await expect(
      reset.execute(DEVICE, { ...REQUEST, password: "nope" }),
    ).rejects.toBeInstanceOf(WrongPassword);
    expect(events).toEqual(["password"]);
    expect(updater.preResetBackups).toEqual([]);
    expect(repository.plans).toEqual([]);
  });

  it("refuses a weight a day would not accept", async () => {
    const { reset, events } = setup();

    await expect(
      reset.execute(DEVICE, { ...REQUEST, todayWeightKg: 500 }),
    ).rejects.toBeInstanceOf(InvalidInputError);
    expect(events).toEqual(["password"]);
  });

  it("is refused during an update, before any backup", async () => {
    const { reset, updater, repository } = setup();
    updater.running = operation({ state: "running", finishedAt: null });

    await expect(reset.execute(DEVICE, REQUEST)).rejects.toMatchObject({
      refusal: "update_in_progress",
      message: RESET_DURING_UPDATE_MESSAGE,
    });
    expect(updater.preResetBackups).toEqual([]);
    expect(repository.plans).toEqual([]);
  });

  it("changes nothing when the backup fails", async () => {
    const { reset, updater, repository, events, gate } = setup();
    updater.backupFailure = new UpdaterRefusedError(
      "backup-failed",
      "The backup could not be written.",
    );

    await expect(reset.execute(DEVICE, REQUEST)).rejects.toMatchObject({
      refusal: "reset_refused",
      message: "The backup could not be written. Nothing was reset.",
    });
    expect(repository.plans).toEqual([]);
    expect(events).not.toContain("transaction");
    expect(events.at(-1)).toBe("engine released");
    expect(gate.heldBy).toBeNull();
  });

  it("changes nothing when the updater stops answering", async () => {
    const { reset, updater, repository } = setup();
    updater.backupFailure = new UpdaterUnavailableError("gone");

    await expect(reset.execute(DEVICE, REQUEST)).rejects.toMatchObject({
      refusal: "updater_unavailable",
    });
    expect(repository.plans).toEqual([]);
  });

  it("keeps the backup and reports the failure when the transaction fails", async () => {
    const { reset, updater, repository, gate } = setup();
    repository.failure = new Error("the database refused");

    await expect(reset.execute(DEVICE, REQUEST)).rejects.toThrow(
      "the database refused",
    );
    expect(updater.preResetBackups).toHaveLength(1);
    expect(repository.resets).toEqual([]);
    expect(gate.heldBy).toBeNull();
  });

  it("runs one at a time: a second request is refused while the first runs", async () => {
    const { reset, updater } = setup();
    let release: () => void = () => undefined;
    const takeBackup = updater.takePreResetBackup.bind(updater);
    updater.takePreResetBackup = async () => {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
      return takeBackup();
    };

    const first = reset.execute(DEVICE, REQUEST);
    await new Promise((resolve) => setImmediate(resolve));

    await expect(reset.execute(DEVICE, REQUEST)).rejects.toMatchObject({
      refusal: "update_in_progress",
      message: "LifeOS is busy with a fresh start. Wait for it to end.",
    });
    release();
    await expect(first).resolves.toMatchObject({ estimatedDays: 6 });
  });
});

describe("UndoReset", () => {
  it("asks the updater to restore, sending no backup name", async () => {
    const { reset, undo, updater } = setup();
    await reset.execute(DEVICE, REQUEST);

    const started = await undo.execute(DEVICE, PASSWORD);

    expect(started).toMatchObject({ direction: "restore", state: "running" });
    expect(updater.undoStarted).toBe(1);
  });

  it("is refused without the Files password", async () => {
    const { reset, undo, updater } = setup();
    await reset.execute(DEVICE, REQUEST);

    await expect(undo.execute(DEVICE, "nope")).rejects.toBeInstanceOf(
      WrongPassword,
    );
    expect(updater.undoStarted).toBe(0);
  });

  it("is refused after seven days", async () => {
    const { reset, undo, updater, clock } = setup();
    await reset.execute(DEVICE, REQUEST);
    clock.moveTo(new Date("2026-12-04T21:10:05.000Z"));

    await expect(undo.execute(DEVICE, PASSWORD)).rejects.toMatchObject({
      refusal: "reset_refused",
    });
    expect(updater.undoStarted).toBe(0);
  });

  it("is possible until the last second of the seventh day", async () => {
    const { reset, undo, clock } = setup();
    await reset.execute(DEVICE, REQUEST);
    clock.moveTo(new Date("2026-12-04T21:10:04.000Z"));

    await expect(undo.execute(DEVICE, PASSWORD)).resolves.toMatchObject({
      direction: "restore",
    });
  });

  it("is refused when LifeOS never reset", async () => {
    const { undo } = setup();

    await expect(undo.execute(DEVICE, PASSWORD)).rejects.toMatchObject({
      refusal: "reset_refused",
      message: "There is no fresh start to undo.",
    });
  });

  it("is refused when the updater would restore another backup than the one of this reset", async () => {
    const { reset, undo, updater } = setup();
    await reset.execute(DEVICE, REQUEST);
    updater.undoPlan = {
      backup: {
        name: "lifeos-2026-11-28T08-00-00Z-pre-reset",
        createdAt: "2026-11-28T08:00:00.000Z",
      },
      refusal: null,
    };

    await expect(undo.execute(DEVICE, PASSWORD)).rejects.toMatchObject({
      refusal: "reset_refused",
    });
    expect(updater.undoStarted).toBe(0);
  });

  it("is refused during an update", async () => {
    const { reset, undo, updater } = setup();
    await reset.execute(DEVICE, REQUEST);
    updater.undoPlan = {
      backup: updater.preResetBackups[0] ?? null,
      refusal: { code: "busy", message: "Another update is in progress." },
    };

    await expect(undo.execute(DEVICE, PASSWORD)).rejects.toMatchObject({
      refusal: "update_in_progress",
      message: "Another update is in progress.",
    });
  });

  it("is refused without an updater", async () => {
    const { undo } = setup({ configured: false });

    await expect(undo.execute(DEVICE, PASSWORD)).rejects.toMatchObject({
      refusal: "updater_unavailable",
    });
  });
});

describe("GetFreshStart", () => {
  it("describes an installation that never reset", async () => {
    const { overview } = setup();

    expect(await overview.execute()).toMatchObject({
      available: true,
      unavailableReason: null,
      trackingStartDate: null,
      lastWeight: { weightKg: 101 },
      todayWeightKg: null,
      missingWeightDays: 6,
      lastReset: null,
      scoreBuildUp: null,
    });
  });

  it("says why a fresh start is not possible without an updater", async () => {
    const { overview } = setup({ configured: false });

    expect(await overview.execute()).toMatchObject({
      available: false,
      unavailableReason: RESET_NEEDS_UPDATER_MESSAGE,
    });
  });

  it("gives the start date, the reset and its undo after a fresh start", async () => {
    const { reset, overview, clock } = setup();
    await reset.execute(DEVICE, { ...REQUEST, categories: ["drinks", "gym"] });
    clock.moveTo(new Date("2026-11-29T10:00:00.000Z"));

    const answer = await overview.execute();

    expect(formatCalendarDate(answer.trackingStartDate ?? answer.today)).toBe(
      "2026-11-27",
    );
    expect(answer.categoryStarts).toMatchObject({
      drinks: unsafeCalendarDate(2026, 11, 27),
      gym: unsafeCalendarDate(2026, 11, 27),
      outings: null,
    });
    expect(answer.scoreBuildUp).toEqual({ day: 3, days: 30 });
    expect(answer.lastReset?.undo).toEqual({
      state: "available",
      until: new Date("2026-12-04T21:10:04.000Z"),
      reason: null,
    });
    expect(answer.missingWeightDays).toBe(1);
  });

  it("no longer offers the undo after seven days, without asking the updater", async () => {
    const { reset, overview, clock, updater } = setup();
    await reset.execute(DEVICE, REQUEST);
    clock.moveTo(new Date("2026-12-10T10:00:00.000Z"));
    updater.reachable = false;

    expect((await overview.lastReset())?.undo.state).toBe("expired");
  });

  it("says the undo is not available while the updater does not answer", async () => {
    const { reset, overview, updater } = setup();
    await reset.execute(DEVICE, REQUEST);
    updater.reachable = false;

    expect((await overview.lastReset())?.undo).toMatchObject({
      state: "unavailable",
      reason: "The updater does not answer. System status says what to do.",
    });
  });
});

describe("MilestonesRunner.exclusively", () => {
  it("waits for the run in progress, holds new runs, then runs once for the requests received meanwhile", async () => {
    const order: string[] = [];
    let finishRun: () => void = () => undefined;
    let runs = 0;
    const runner = new MilestonesRunner({
      execute: async () => {
        runs += 1;
        order.push(`run ${String(runs)} starts`);
        if (runs === 1) {
          await new Promise<void>((resolve) => {
            finishRun = resolve;
          });
        }
        order.push(`run ${String(runs)} ends`);
        return NO_RUN_ADDITIONS;
      },
    });
    runner.request();
    await new Promise((resolve) => setImmediate(resolve));

    const held = runner.exclusively(async () => {
      order.push("reset starts");
      runner.request();
      await new Promise((resolve) => setImmediate(resolve));
      order.push("reset ends");
    });
    await new Promise((resolve) => setImmediate(resolve));
    finishRun();
    await held;
    await runner.settled();

    expect(order).toEqual([
      "run 1 starts",
      "run 1 ends",
      "reset starts",
      "reset ends",
      "run 2 starts",
      "run 2 ends",
    ]);
  });

  it("releases the engine when the work fails", async () => {
    let runs = 0;
    const runner = new MilestonesRunner({
      execute: () => {
        runs += 1;
        return Promise.resolve(NO_RUN_ADDITIONS);
      },
    });

    await expect(
      runner.exclusively(() => Promise.reject(new Error("failed"))),
    ).rejects.toThrow("failed");
    runner.request();
    await runner.settled();

    expect(runs).toBe(1);
  });
});
