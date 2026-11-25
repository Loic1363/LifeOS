import {
  operationSchema,
  systemStatusResponseSchema,
  updatesResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import {
  FakeDiskProbe,
  FakeReleasesSource,
  FakeUpdaterClient,
  MemoryPreferences,
  MemoryTokenStore,
  RELEASES_TOKEN,
  operation,
  release,
} from "../../../test/fake-updates.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { parseBody } from "../../../test/response-body.js";
import {
  type TestApi,
  type TestUpdates,
  startTestApi,
} from "../../../test/start-test-api.js";
import { TEST_BACKUPS_CONFIGURATION } from "../../../test/fake-about.js";

const NOW = new Date("2026-11-25T12:00:00.000Z");
const PASSWORD = "correct horse battery";

let api: TestApi | undefined;

afterEach(async () => {
  await api?.app.close();
  api = undefined;
});

interface Setup {
  readonly updater: FakeUpdaterClient;
  readonly releases: FakeReleasesSource;
  readonly tokens: MemoryTokenStore;
  readonly preferences: MemoryPreferences;
  readonly disk: FakeDiskProbe;
  readonly server: TestApi["server"];
}

async function started(
  options: { passwordSet?: boolean; updates?: Partial<TestUpdates> } = {},
): Promise<Setup> {
  const updater = new FakeUpdaterClient();
  const releases = new FakeReleasesSource();
  const tokens = new MemoryTokenStore();
  const preferences = new MemoryPreferences();
  const disk = new FakeDiskProbe();
  releases.releases = [
    release("0.2.1"),
    release("0.2.0"),
    release("0.3.0-rc.1"),
    release("0.1.0"),
  ];
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock: new FixedClock(NOW),
    updates: {
      updater,
      releases,
      tokens,
      preferences,
      disk,
      ...options.updates,
    },
  });
  if (options.passwordSet !== false) {
    await request(api.server)
      .put("/api/files-lock/password")
      .send({ currentPassword: null, newPassword: PASSWORD })
      .expect(200);
  }
  return { updater, releases, tokens, preferences, disk, server: api.server };
}

async function overview(setup: Setup) {
  return parseBody(
    await request(setup.server).get("/api/updates").expect(200),
    updatesResponseSchema,
  );
}

async function withToken(setup: Setup) {
  return request(setup.server)
    .put("/api/updates/releases-token")
    .send({ token: RELEASES_TOKEN, password: PASSWORD })
    .expect(200);
}

describe("the releases", () => {
  it("say why they cannot be read without a token, and the rest of LifeOS works", async () => {
    const setup = await started();
    const answer = await overview(setup);
    expect(answer).toMatchObject({
      installedVersion: "0.2.0",
      updaterStatus: "reachable",
      releases: [],
      releasesState: { status: "no-token" },
      offer: null,
      releasesToken: { set: false, expiresOn: null },
    });
    await request(setup.server).get("/api/about").expect(200);
    await request(setup.server).get("/api/goals").expect(200);
  });

  it("are read with the token, which is stored and never sent back", async () => {
    const setup = await started();
    const stored = await withToken(setup);
    expect(JSON.stringify(stored.body)).not.toContain(RELEASES_TOKEN);
    expect(setup.tokens.stored).toEqual({
      token: RELEASES_TOKEN,
      expiresOn: "2027-11-25",
    });
    expect(setup.releases.tokensSeen).toContain(RELEASES_TOKEN);

    const answer = await overview(setup);
    expect(JSON.stringify(answer)).not.toContain(RELEASES_TOKEN);
    expect(answer.releasesState.status).toBe("readable");
    expect(answer.releasesToken).toEqual({
      set: true,
      expiresOn: "2027-11-25",
    });
    expect(
      answer.releases.map((item) => [
        item.version,
        item.relation,
        item.refusal,
      ]),
    ).toEqual([
      ["0.3.0-rc.1", "newer", null],
      ["0.2.1", "newer", null],
      ["0.2.0", "installed", "installed"],
      ["0.1.0", "older", "no-updater"],
    ]);
    expect(answer.offer).toBe("0.2.1");
  });

  it("say that GitHub cannot be reached without network, and the rest of LifeOS works", async () => {
    const setup = await started();
    setup.releases.unreachable();
    const stored = parseBody(await withToken(setup), updatesResponseSchema);
    expect(stored.releasesState).toMatchObject({
      status: "unreachable",
      detail:
        "GitHub cannot be reached: the server may have no internet access right now.",
    });
    expect(stored.releasesToken).toEqual({ set: true, expiresOn: null });
    expect(stored.offer).toBeNull();
    const checked = parseBody(
      await request(setup.server).post("/api/updates/check").expect(200),
      updatesResponseSchema,
    );
    expect(checked.releasesState.status).toBe("unreachable");
    await request(setup.server).get("/api/about").expect(200);
  });

  it("refuses a token GitHub refuses and keeps none", async () => {
    const setup = await started();
    const { ReleasesUnavailableError } =
      await import("../../application/updates/updates-ports.js");
    setup.releases.failure = new ReleasesUnavailableError(
      "refused",
      "GitHub does not accept the token.",
    );
    const answer = await request(setup.server)
      .put("/api/updates/releases-token")
      .send({ token: RELEASES_TOKEN, password: PASSWORD })
      .expect(502);
    expect(answer.body).toMatchObject({
      error: { code: "releases_unavailable" },
    });
    expect(setup.tokens.stored).toBeNull();
  });
});

describe("the Files password", () => {
  const protectedRequests: readonly [
    string,
    string,
    Record<string, unknown>,
  ][] = [
    [
      "post",
      "/api/updates/install",
      { version: "0.2.1", acceptedRestore: null },
    ],
    ["put", "/api/updates/preferences", { automatic: true }],
    ["put", "/api/updates/releases-token", { token: RELEASES_TOKEN }],
    ["delete", "/api/updates/releases-token", {}],
    ["put", "/api/updates/registry-token-expiry", { expiresOn: "2027-11-25" }],
  ];

  it.each(protectedRequests)(
    "is required by %s %s",
    async (method, path, body) => {
      const setup = await started();
      const call = (extra: Record<string, unknown>) =>
        method === "post"
          ? request(setup.server)
              .post(path)
              .send({ ...body, ...extra })
          : method === "put"
            ? request(setup.server)
                .put(path)
                .send({ ...body, ...extra })
            : request(setup.server)
                .delete(path)
                .send({ ...body, ...extra });
      await call({}).expect(400);
      const wrong = await call({ password: "not the password" }).expect(401);
      expect(wrong.body).toMatchObject({ error: { code: "wrong_password" } });
      expect(setup.updater.installs).toEqual([]);
      expect(setup.tokens.stored).toBeNull();
      expect(setup.preferences.stored.automatic).toBe(false);
      expect(setup.preferences.stored.registryTokenExpiresOn).toBeNull();
    },
  );

  it("must be set before anything is installed", async () => {
    const setup = await started({ passwordSet: false });
    const answer = await request(setup.server)
      .post("/api/updates/install")
      .send({ version: "0.2.1", password: "anything", acceptedRestore: null })
      .expect(409);
    expect(answer.body).toMatchObject({ error: { code: "password_not_set" } });
    expect(setup.updater.installs).toEqual([]);
  });

  it("lets an update and the settings through", async () => {
    const setup = await started();
    const started202 = await request(setup.server)
      .post("/api/updates/install")
      .send({ version: "0.2.1", password: PASSWORD, acceptedRestore: null })
      .expect(202);
    expect(parseBody(started202, operationSchema).state).toBe("running");
    expect(setup.updater.installs).toEqual([
      { version: "0.2.1", trigger: "user", acceptedRestore: null },
    ]);
    await request(setup.server)
      .put("/api/updates/preferences")
      .send({ automatic: true, password: PASSWORD })
      .expect(200);
    await request(setup.server)
      .put("/api/updates/registry-token-expiry")
      .send({ expiresOn: "2027-06-01", password: PASSWORD })
      .expect(200);
    expect(setup.preferences.stored).toMatchObject({
      automatic: true,
      registryTokenExpiresOn: "2027-06-01",
    });
  });
});

describe("the offer of a new version", () => {
  it("waits until the next day after Later, and goes away for a skipped version, without a password", async () => {
    const setup = await started();
    await withToken(setup);
    const later = parseBody(
      await request(setup.server).post("/api/updates/remind-later").expect(200),
      updatesResponseSchema,
    );
    expect(later.offer).toBeNull();
    expect(setup.preferences.stored.remindAfter).toBe(
      "2026-11-25T23:00:00.000Z",
    );
    setup.preferences.stored = {
      ...setup.preferences.stored,
      remindAfter: null,
    };
    const skipped = parseBody(
      await request(setup.server)
        .post("/api/updates/skip")
        .send({ version: "0.2.1" })
        .expect(200),
      updatesResponseSchema,
    );
    expect(skipped.offer).toBeNull();
  });

  it("is not made during an operation", async () => {
    const setup = await started();
    await withToken(setup);
    setup.updater.running = operation({ state: "running", finishedAt: null });
    expect((await overview(setup)).offer).toBeNull();
  });
});

describe("the operations", () => {
  it("refuse a second one clearly", async () => {
    const setup = await started();
    setup.updater.refusal = {
      code: "busy",
      message: "Another update or rollback is in progress. Wait for it to end.",
    };
    const answer = await request(setup.server)
      .post("/api/updates/install")
      .send({ version: "0.2.1", password: PASSWORD, acceptedRestore: null })
      .expect(409);
    expect(answer.body).toEqual({
      error: {
        code: "update_in_progress",
        message:
          "Another update or rollback is in progress. Wait for it to end.",
        issues: [],
      },
    });
  });

  it("show an automatic update once", async () => {
    const setup = await started();
    setup.updater.operations.unshift(operation({ trigger: "automatic" }));
    const first = await overview(setup);
    expect(first.notice?.id).toBe("20261125T143000Z-0a1b");
    await request(setup.server)
      .post("/api/updates/notice-seen")
      .send({ operationId: "20261125T143000Z-0a1b" })
      .expect(200);
    expect((await overview(setup)).notice).toBeNull();
  });

  it("show an automatic rollback after a failure once, with its reason", async () => {
    const setup = await started();
    setup.updater.operations.unshift(
      operation({
        state: "rolled-back",
        failure: "unhealthy",
        reason: "The service api keeps stopping (restarting).",
      }),
    );
    expect((await overview(setup)).notice).toMatchObject({
      state: "rolled-back",
      reason: "The service api keeps stopping (restarting).",
    });
  });

  it("answer the progress and the details", async () => {
    const setup = await started();
    setup.updater.operations.unshift(operation());
    await request(setup.server).get("/api/updates/operation").expect(200);
    const detail = await request(setup.server)
      .get("/api/updates/history/20261125T143000Z-0a1b")
      .expect(200);
    expect(detail.body).toMatchObject({ log: "the log" });
    await request(setup.server)
      .get("/api/updates/history/../../etc")
      .expect(404);
    await request(setup.server)
      .get("/api/updates/history/20261125T143000Z-ffff")
      .expect(404);
  });

  it("say that the updater is missing in a build without it", async () => {
    const setup = await started({
      updates: { updater: new FakeUpdaterClient(false) },
    });
    expect((await overview(setup)).updaterStatus).toBe("not-configured");
    const answer = await request(setup.server)
      .post("/api/updates/install")
      .send({ version: "0.2.1", password: PASSWORD, acceptedRestore: null })
      .expect(503);
    expect(answer.body).toMatchObject({
      error: { code: "updater_unavailable" },
    });
  });

  it("refuse a version that is not one", async () => {
    const setup = await started();
    await request(setup.server).get("/api/updates/plan/latest").expect(400);
    await request(setup.server).get("/api/updates/plan/0.2.1").expect(200);
  });
});

describe("GET /api/system-status", () => {
  it("names the problems: a full disk refuses updates, an expired token, an updater that does not answer", async () => {
    const setup = await started();
    setup.disk.spaces.set(TEST_BACKUPS_CONFIGURATION.folder, {
      freeBytes: 2 * 1024 ** 3,
      totalBytes: 100 * 1024 ** 3,
    });
    setup.preferences.stored = {
      ...setup.preferences.stored,
      registryTokenExpiresOn: "2026-12-10",
    };
    setup.updater.reachable = false;
    const status = parseBody(
      await request(setup.server).get("/api/system-status").expect(200),
      systemStatusResponseSchema,
    );
    expect(status).toMatchObject({
      dataDisk: { state: "problem", updatesRefused: true },
      updater: { state: "problem", status: "unreachable" },
      services: { state: "unknown" },
      registryToken: { state: "warning", daysLeft: 15 },
      releasesToken: { state: "unknown", set: false },
      database: { state: "ok", up: true },
    });
  });

  it("names a registry token refused at the last download", async () => {
    const setup = await started();
    setup.updater.operations.unshift(
      operation({ state: "not-applied", failure: "pull-unauthorized" }),
    );
    const status = parseBody(
      await request(setup.server).get("/api/system-status").expect(200),
      systemStatusResponseSchema,
    );
    expect(status.registryToken).toMatchObject({
      state: "problem",
      refused: true,
    });
    expect(status.operation.state).toBe("warning");
  });
});
