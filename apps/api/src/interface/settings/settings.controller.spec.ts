import { apiErrorResponseSchema, settingsSchema } from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FakeSettingsRepository } from "../../../test/fake-settings-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";

const NOON = new Date("2026-11-18T11:00:00Z");

let settings: FakeSettingsRepository;
let api: TestApi;

beforeEach(async () => {
  settings = new FakeSettingsRepository();
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock: new FixedClock(NOON),
    settings,
  });
});

afterEach(async () => {
  await api.app.close();
});

function issuesOf(response: request.Response) {
  return parseBody(response, apiErrorResponseSchema).error.issues;
}

async function storedSettings() {
  return parseBody(
    await request(api.server).get("/api/settings").expect(200),
    settingsSchema,
  );
}

describe("GET /api/settings", () => {
  it("answers with the default theme while none was chosen", async () => {
    const response = await request(api.server)
      .get("/api/settings")
      .expect(200)
      .expect("Content-Type", /json/);

    expect(parseBody(response, settingsSchema)).toEqual({ themeId: "default" });
  });
});

describe("PUT /api/settings", () => {
  it("stores the theme and answers with it", async () => {
    const response = await request(api.server)
      .put("/api/settings")
      .send({ themeId: "default-dark" })
      .expect(200);

    expect(parseBody(response, settingsSchema)).toEqual({
      themeId: "default-dark",
    });
    expect(await storedSettings()).toEqual({ themeId: "default-dark" });
    expect(await settings.load()).toEqual({ themeId: "default-dark" });
  });

  it("accepts a theme it has never heard of, as long as it is a slug", async () => {
    await request(api.server)
      .put("/api/settings")
      .send({ themeId: "pixel-art-2" })
      .expect(200);

    expect(await storedSettings()).toEqual({ themeId: "pixel-art-2" });
  });

  it("accepts a theme of 40 characters and refuses one of 41", async () => {
    await request(api.server)
      .put("/api/settings")
      .send({ themeId: "a".repeat(40) })
      .expect(200);
    const refused = await request(api.server)
      .put("/api/settings")
      .send({ themeId: "a".repeat(41) })
      .expect(400);

    expect(issuesOf(refused).map((issue) => issue.path)).toEqual(["themeId"]);
    expect(await storedSettings()).toEqual({ themeId: "a".repeat(40) });
  });

  it.each(["Default Dark", "default_dark", "-dark", "dark-", "a--b", ""])(
    "refuses the theme %j, which is not a slug, and keeps the current one",
    async (themeId) => {
      const response = await request(api.server)
        .put("/api/settings")
        .send({ themeId })
        .expect(400);

      expect(issuesOf(response)).toEqual([
        {
          path: "themeId",
          message: "must be lower-case words joined by hyphens",
        },
      ]);
      expect(await storedSettings()).toEqual({ themeId: "default" });
    },
  );

  it("refuses a body without a theme, with a theme that is not a text, or with another field", async () => {
    const missing = await request(api.server)
      .put("/api/settings")
      .send({})
      .expect(400);
    const number = await request(api.server)
      .put("/api/settings")
      .send({ themeId: 7 })
      .expect(400);
    await request(api.server)
      .put("/api/settings")
      .send({ themeId: "default-dark", accent: "red" })
      .expect(400);

    expect(issuesOf(missing).map((issue) => issue.path)).toEqual(["themeId"]);
    expect(issuesOf(number).map((issue) => issue.path)).toEqual(["themeId"]);
    expect(await storedSettings()).toEqual({ themeId: "default" });
  });
});
