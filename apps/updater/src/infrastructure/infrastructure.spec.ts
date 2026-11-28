import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { newOperation } from "../domain/operation-record.ts";
import {
  DockerCli,
  DockerCommandRefused,
  childEnvironment,
} from "./docker-runner.ts";
import { servicesOfPs } from "./docker-stack.ts";
import { FileOperationStore, HISTORY_KEPT } from "./file-operation-store.ts";
import { FolderBackupShelf } from "./host-probes.ts";

let folder = "";

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "lifeos-updater-"));
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

describe("the environment of Docker commands", () => {
  it("keeps only what the CLI needs, so that no variable of the updater changes the stack", () => {
    expect(
      childEnvironment({
        PATH: "/usr/bin",
        DOCKER_CONFIG: "/docker-config",
        LIFEOS_VERSION: "0.2.0",
        LIFEOS_REGISTRY: "ghcr.io/owner",
        POSTGRES_PASSWORD: "secret",
        UPDATER_VERSION: "0.2.0",
      }),
    ).toEqual({
      HOME: "/tmp",
      PATH: "/usr/bin",
      DOCKER_CONFIG: "/docker-config",
    });
  });
});

describe("DockerCli", () => {
  it("refuses a command outside the fixed actions before starting any process", async () => {
    const docker = new DockerCli(
      {
        project: "lifeos-production",
        dataDir: "/mnt/ssd/lifeos",
        registry: "ghcr.io/owner",
      },
      { PATH: "" },
    );
    await expect(
      docker.run(["system", "prune", "-f"], { timeoutMs: 1000 }),
    ).rejects.toBeInstanceOf(DockerCommandRefused);
    await expect(
      docker.pipeToFolder(["cp", "old-container:/etc/.", "-"], folder, {
        timeoutMs: 1000,
      }),
    ).rejects.toBeInstanceOf(DockerCommandRefused);
  });
});

describe("servicesOfPs", () => {
  it("reads the services of the project, one object per line or as an array", () => {
    const lines = [
      '{"ID":"4f0c1d2e3a5b","Service":"api","State":"running","Health":"healthy","ExitCode":0}',
      '{"ID":"9a8b7c6d5e4f","Service":"migrate","State":"exited","Health":"","ExitCode":0}',
      '{"Service":"proxy","State":"restarting","Health":"","ExitCode":1}',
    ].join("\n");
    const expected = [
      {
        containerId: "4f0c1d2e3a5b",
        service: "api",
        state: "running",
        health: "healthy",
        exitCode: null,
      },
      {
        containerId: "9a8b7c6d5e4f",
        service: "migrate",
        state: "exited",
        health: "none",
        exitCode: 0,
      },
      {
        containerId: null,
        service: "proxy",
        state: "restarting",
        health: "none",
        exitCode: null,
      },
    ];
    expect(servicesOfPs(lines)).toEqual(expected);
    expect(servicesOfPs(`[${lines.split("\n").join(",")}]`)).toEqual(expected);
    expect(servicesOfPs("")).toEqual([]);
  });
});

describe("FileOperationStore", () => {
  const plan = {
    version: "0.2.1",
    installedVersion: "0.2.0",
    direction: "update",
    restore: null,
    refusal: null,
  } as const;

  it("keeps the operation in progress, then moves it to the history with its log", async () => {
    const store = new FileOperationStore(folder);
    const stored = newOperation({
      id: "20261125T143000Z-0a1b",
      trigger: "user",
      plan,
      now: new Date("2026-11-25T14:30:00Z"),
    });
    await store.save(stored);
    expect(await store.current()).toEqual(stored);
    await store.appendLog(stored.operation.id, "first line");
    await store.finish(stored);
    expect(await store.current()).toBeNull();
    expect(await store.history()).toEqual([stored.operation]);
    expect(await store.find(stored.operation.id)).toEqual({
      operation: stored.operation,
      log: "first line\n",
    });
    expect(await store.find("../../secret")).toBeNull();
  });

  it(`keeps the ${String(HISTORY_KEPT)} newest operations`, async () => {
    const store = new FileOperationStore(folder);
    for (let index = 0; index < HISTORY_KEPT + 2; index += 1) {
      const minute = String(index % 60).padStart(2, "0");
      const hour = String(10 + Math.floor(index / 60)).padStart(2, "0");
      await store.finish(
        newOperation({
          id: `20261125T${hour}${minute}00Z-0a1b`,
          trigger: "user",
          plan,
          now: new Date("2026-11-25T14:30:00Z"),
        }),
      );
    }
    const history = await store.history();
    expect(history).toHaveLength(HISTORY_KEPT);
    expect(history[0]?.id).toBe("20261125T114100Z-0a1b");
  });

  it("writes and clears the result of a handover", async () => {
    const store = new FileOperationStore(folder);
    await store.writeHandoverResult({
      operationId: "x",
      ok: false,
      reason: "unhealthy",
    });
    expect(await store.handoverResult()).toEqual({
      operationId: "x",
      ok: false,
      reason: "unhealthy",
    });
    await store.clearHandoverResult();
    expect(await store.handoverResult()).toBeNull();
  });
});

describe("FolderBackupShelf", () => {
  it("reads the kind, the versions and the migration level of each backup", async () => {
    const name = "lifeos-2026-11-25T14-30-00Z-pre-update";
    await mkdir(join(folder, name));
    await mkdir(join(folder, "lifeos-2026-11-25T14-31-00Z-daily.partial"));
    await mkdir(join(folder, "not-a-backup"));
    await writeFile(
      join(folder, name, "manifest.json"),
      JSON.stringify({
        kind: "pre-update",
        createdAt: "2026-11-25T14:30:00.400Z",
        migration: { latest: "m18", applied: 18 },
        update: { from: "0.2.0", to: "0.2.1" },
      }),
    );
    expect(await new FolderBackupShelf(folder).list()).toEqual([
      {
        name,
        kind: "pre-update",
        createdAt: new Date("2026-11-25T14:30:00.400Z"),
        migration: { latest: "m18", applied: 18 },
        update: { from: "0.2.0", to: "0.2.1" },
      },
    ]);
    expect(
      await readFile(join(folder, name, "manifest.json"), "utf8"),
    ).toContain("pre-update");
  });
});
