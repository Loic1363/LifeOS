import { apiErrorResponseSchema } from "@lifeos/contracts";
import { Logger } from "@nestjs/common";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { bodyOf, parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";
import {
  INTERNAL_ERROR_MESSAGE,
  INVALID_REQUEST_MESSAGE,
  NOT_FOUND_MESSAGE,
} from "./api-exception.filter.js";

const NOON_ON_THE_ELEVENTH = new Date("2026-11-11T12:00:00Z");
const SECRET_DETAIL = "connection to 10.0.0.7 refused for user lifeos";

class BrokenDayLogRepository extends FakeDayLogRepository {
  override find(): Promise<never> {
    return Promise.reject(new Error(SECRET_DETAIL));
  }
}

let api: TestApi;

async function startWith(dayLogs: FakeDayLogRepository): Promise<void> {
  api = await startTestApi({
    dayLogs,
    goals: new FakeGoalsRepository(),
    clock: new FixedClock(NOON_ON_THE_ELEVENTH),
  });
}

afterEach(async () => {
  vi.restoreAllMocks();
  await api.app.close();
});

describe("an invalid request", () => {
  beforeEach(async () => {
    await startWith(new FakeDayLogRepository());
  });

  it("answers 400 validation_failed with one issue per field", async () => {
    const response = await request(api.server)
      .put("/api/days/2026-11-10")
      .send({ weightKg: 500, mood: 9 })
      .expect(400)
      .expect("Content-Type", /json/);

    const { error } = parseBody(response, apiErrorResponseSchema);
    expect(error.code).toBe("validation_failed");
    expect(error.message).toBe(INVALID_REQUEST_MESSAGE);
    expect(error.issues.map((issue) => issue.path)).toEqual([
      "weightKg",
      "mood",
    ]);
  });

  it("answers 400 validation_failed for a body that is not JSON", async () => {
    const response = await request(api.server)
      .put("/api/days/2026-11-10")
      .set("Content-Type", "application/json")
      .send('{"weightKg": ')
      .expect(400);

    const { error } = parseBody(response, apiErrorResponseSchema);
    expect(error.code).toBe("validation_failed");
    expect(error.message).toBe(INVALID_REQUEST_MESSAGE);
    expect(error.issues).toHaveLength(1);
    expect(error.issues[0]?.path).toBe("");
  });
});

describe("an unknown route", () => {
  beforeEach(async () => {
    await startWith(new FakeDayLogRepository());
  });

  it.each([
    ["GET", "/api/nothing-here"],
    ["GET", "/somewhere-else"],
    ["POST", "/api/days/2026-11-10"],
  ])("answers 404 not_found for %s %s", async (method, path) => {
    const call =
      method === "GET"
        ? request(api.server).get(path)
        : request(api.server).post(path);
    const response = await call.expect(404).expect("Content-Type", /json/);

    expect(parseBody(response, apiErrorResponseSchema)).toEqual({
      error: { code: "not_found", message: NOT_FOUND_MESSAGE, issues: [] },
    });
  });
});

describe("an unexpected failure", () => {
  beforeEach(async () => {
    await startWith(new BrokenDayLogRepository());
  });

  it("answers 500 internal_error with a generic message", async () => {
    vi.spyOn(Logger.prototype, "error").mockImplementation(() => undefined);

    const response = await request(api.server)
      .get("/api/days/2026-11-10")
      .expect(500)
      .expect("Content-Type", /json/);

    expect(parseBody(response, apiErrorResponseSchema)).toEqual({
      error: {
        code: "internal_error",
        message: INTERNAL_ERROR_MESSAGE,
        issues: [],
      },
    });
    expect(JSON.stringify(bodyOf(response))).not.toContain(SECRET_DETAIL);
  });

  it("writes the details to the server log only", async () => {
    const logged = vi
      .spyOn(Logger.prototype, "error")
      .mockImplementation(() => undefined);

    await request(api.server).get("/api/days/2026-11-10").expect(500);

    expect(logged).toHaveBeenCalledTimes(1);
    expect(String(logged.mock.calls[0]?.[0])).toContain(SECRET_DETAIL);
  });
});
