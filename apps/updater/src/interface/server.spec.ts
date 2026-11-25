import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import { fixture } from "../../test/fakes.ts";
import { UpdaterService } from "../application/updater-service.ts";
import { readUpdaterConfiguration } from "./configuration.ts";
import { createUpdaterServer, secretMatches } from "./server.ts";

const SECRET = "a".repeat(64);

let server: Server | null = null;

async function started(
  options: { peerIsApi?: boolean; secret?: string | null; slow?: boolean } = {},
) {
  const setup = fixture();
  const dependencies =
    options.slow === true
      ? {
          ...setup.dependencies,
          sleep: async (milliseconds: number) => {
            await setup.dependencies.sleep(milliseconds);
            await new Promise((resolve) => setTimeout(resolve, 20));
          },
        }
      : setup.dependencies;
  const service = new UpdaterService(dependencies, "service", () => undefined);
  server = createUpdaterServer({
    service,
    secret: () =>
      Promise.resolve(options.secret === undefined ? SECRET : options.secret),
    peerAllowed: () => Promise.resolve(options.peerIsApi ?? true),
    log: () => undefined,
  });
  await new Promise<void>((resolve) => server?.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  const call = (
    path: string,
    init: RequestInit = {},
    secret: string | null = SECRET,
  ) =>
    fetch(`http://127.0.0.1:${String(port)}${path}`, {
      ...init,
      headers: {
        ...(secret === null ? {} : { authorization: `Bearer ${secret}` }),
        "content-type": "application/json",
      },
    });
  return { ...setup, service, call };
}

async function stopped(): Promise<void> {
  const running = server;
  server = null;
  if (running !== null) {
    await new Promise((resolve) => running.close(resolve));
  }
}

afterEach(stopped);

describe("who the updater answers", () => {
  it("refuses a request without the secret", async () => {
    const { call } = await started();
    const response = await call("/state", {}, null);
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: { code: "unauthorized", message: "The updater needs its secret." },
    });
  });

  it("refuses a wrong secret, and every secret when its file cannot be read", async () => {
    expect(
      (await (await started()).call("/state", {}, "b".repeat(64))).status,
    ).toBe(401);
    await stopped();
    expect(
      (await (await started({ secret: null })).call("/state")).status,
    ).toBe(401);
  });

  it("refuses a caller that is not the API, even with the secret", async () => {
    const { call } = await started({ peerIsApi: false });
    expect((await call("/state")).status).toBe(403);
  });

  it("answers its health check from inside its own container only, without the secret", async () => {
    const { call } = await started({ peerIsApi: false });
    expect((await call("/health", {}, null)).status).toBe(204);
  });

  it("compares secrets in full and refuses short ones", () => {
    expect(secretMatches(`Bearer ${SECRET}`, SECRET)).toBe(true);
    expect(secretMatches(`Bearer ${SECRET}x`, SECRET)).toBe(false);
    expect(secretMatches("Bearer short", "short")).toBe(false);
    expect(secretMatches(undefined, SECRET)).toBe(false);
  });
});

describe("the fixed actions over HTTP", () => {
  it("reports the installed version and the services", async () => {
    const { call } = await started();
    const state = (await (await call("/state")).json()) as Record<
      string,
      unknown
    >;
    expect(state).toMatchObject({
      installedVersion: "0.2.0",
      updaterVersion: "0.2.0",
      operation: null,
      lastOperation: null,
    });
  });

  it("starts an install and refuses a second one", async () => {
    const { call, stack, service } = await started({ slow: true });
    stack.unhealthy.add("0.2.1");
    const body = JSON.stringify({
      version: "0.2.1",
      trigger: "user",
      acceptedRestore: null,
    });
    const first = await call("/operations", { method: "POST", body });
    expect(first.status).toBe(202);
    const second = await call("/operations", { method: "POST", body });
    expect(second.status).toBe(409);
    expect(await second.json()).toMatchObject({
      error: { code: "refused", refusal: { code: "busy" } },
    });
    await service.settled;
    const history = (await (await call("/operations")).json()) as {
      operations: { id: string; state: string }[];
    };
    expect(history.operations[0]?.state).toBe("rolled-back");
    const detail = (await (
      await call(`/operations/${history.operations[0]?.id ?? ""}`)
    ).json()) as { log: string };
    expect(detail.log).toContain("Error: the API stopped");
  });

  it.each([
    [
      "a project",
      {
        version: "0.2.1",
        trigger: "user",
        acceptedRestore: null,
        project: "other",
      },
    ],
    [
      "an image",
      {
        version: "0.2.1",
        trigger: "user",
        acceptedRestore: null,
        image: "alpine",
      },
    ],
    [
      "a command",
      {
        version: "0.2.1",
        trigger: "user",
        acceptedRestore: null,
        command: "prune",
      },
    ],
    [
      "a version that is not one",
      { version: "latest", trigger: "user", acceptedRestore: null },
    ],
    [
      "a backup path",
      { version: "0.2.1", trigger: "user", acceptedRestore: "x".repeat(200) },
    ],
  ])("refuses a request naming %s", async (_, request) => {
    const { call, stack } = await started();
    const response = await call("/operations", {
      method: "POST",
      body: JSON.stringify(request),
    });
    expect(response.status).toBe(400);
    expect(stack.calls).toEqual([]);
  });

  it("refuses a restore that the plan does not choose", async () => {
    const { call, stack } = await started();
    const response = await call("/operations", {
      method: "POST",
      body: JSON.stringify({
        version: "0.2.1",
        trigger: "user",
        acceptedRestore: "lifeos-2026-11-25T02-30-00Z-daily",
      }),
    });
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({
      error: { code: "plan_changed" },
    });
    expect(stack.calls).toEqual([]);
  });

  it.each([
    ["GET", "/run?command=prune", 404],
    ["POST", "/prune", 404],
    ["DELETE", "/operations", 405],
    ["POST", "/state", 405],
    ["GET", "/plan?version=latest", 400],
    ["GET", "/operations/../../etc", 404],
    ["GET", "/operations/20261125T143000Z-ffff", 404],
  ])("answers %s %s with %d", async (method, path, status) => {
    const { call, stack } = await started();
    expect((await call(path, { method })).status).toBe(status);
    expect(stack.calls).toEqual([]);
  });

  it("plans a version", async () => {
    const { call } = await started();
    expect(await (await call("/plan?version=0.2.1")).json()).toEqual({
      version: "0.2.1",
      installedVersion: "0.2.0",
      direction: "update",
      restore: null,
      refusal: null,
    });
  });
});

describe("readUpdaterConfiguration", () => {
  const BASE = {
    LIFEOS_DATA_DIR: "/mnt/ssd/lifeos/",
    LIFEOS_REGISTRY: "ghcr.io/owner",
    UPDATER_VERSION: "0.2.0",
  };

  it("reads the folder, the project, the registry and the secret file", () => {
    expect(readUpdaterConfiguration(BASE)).toEqual({
      dataDir: "/mnt/ssd/lifeos",
      project: "lifeos-production",
      registry: "ghcr.io/owner",
      port: 8080,
      secretFile: "/mnt/ssd/lifeos/updater-secret/secret",
      apiHost: "api",
      apiHealthUrl: "http://api:3000/api/health",
      updaterVersion: "0.2.0",
    });
  });

  it.each([
    [{ LIFEOS_DATA_DIR: "lifeos" }, "absolute path"],
    [{ LIFEOS_DATA_DIR: "/mnt/../etc" }, "absolute path"],
    [{ LIFEOS_PROJECT: "Other Project" }, "not a Compose project name"],
    [{ LIFEOS_REGISTRY: "ghcr.io/Owner" }, "not a registry name"],
    [{ UPDATER_VERSION: "latest" }, "not a version"],
    [{ UPDATER_PORT: "99999" }, "port number"],
  ])("refuses %j", (change, message) => {
    expect(() => readUpdaterConfiguration({ ...BASE, ...change })).toThrow(
      message,
    );
  });
});
