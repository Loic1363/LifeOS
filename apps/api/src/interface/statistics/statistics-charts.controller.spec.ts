import {
  type StatisticsChartInput,
  apiErrorResponseSchema,
  statisticsChartSchema,
  statisticsChartsResponseSchema,
} from "@lifeos/contracts";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../../test/fake-day-log-repository.js";
import { FakeGoalsRepository } from "../../../test/fake-goals-repository.js";
import { FixedClock } from "../../../test/fixed-clock.js";
import { parseBody } from "../../../test/response-body.js";
import { type TestApi, startTestApi } from "../../../test/start-test-api.js";

const CHARTS = "/api/statistics/charts";
const SLEEP: StatisticsChartInput = {
  title: "Sleep",
  type: "stackedBars",
  series: ["deepSleep", "lightSleep", "remSleep", "awakeTime"],
  days: 30,
};
const WEIGHT: StatisticsChartInput = {
  title: "Weight",
  type: "lines",
  series: ["weight"],
  days: null,
};

let api: TestApi;

beforeEach(async () => {
  api = await startTestApi({
    dayLogs: new FakeDayLogRepository(),
    goals: new FakeGoalsRepository(),
    clock: new FixedClock(new Date("2026-12-15T11:00:00Z")),
  });
});

afterEach(async () => {
  await api.app.close();
});

async function list() {
  const { charts } = parseBody(
    await request(api.server).get(CHARTS).expect(200),
    statisticsChartsResponseSchema,
  );
  return charts;
}

async function create(chart: StatisticsChartInput) {
  return parseBody(
    await request(api.server).post(CHARTS).send(chart).expect(201),
    statisticsChartSchema,
  );
}

async function refusal(chart: unknown): Promise<readonly string[]> {
  const { error } = parseBody(
    await request(api.server)
      .post(CHARTS)
      .send(chart as object)
      .expect(400),
    apiErrorResponseSchema,
  );
  expect(error.code).toBe("validation_failed");
  return error.issues.map(({ path, message }) => `${path}: ${message}`);
}

describe("/api/statistics/charts", () => {
  it("is empty at first, then lists the charts in the order they were added", async () => {
    expect(await list()).toEqual([]);
    expect(await create(SLEEP)).toEqual({ id: 1, ...SLEEP });
    expect(await create(WEIGHT)).toEqual({ id: 2, ...WEIGHT });
    expect(await list()).toEqual([
      { id: 1, ...SLEEP },
      { id: 2, ...WEIGHT },
    ]);
  });

  it("changes a chart where it stands", async () => {
    await create(SLEEP);
    await create(WEIGHT);
    const changed = { ...SLEEP, title: "Nights", days: 90 as const };

    const answer = await request(api.server)
      .put(`${CHARTS}/1`)
      .send(changed)
      .expect(200);

    expect(parseBody(answer, statisticsChartSchema)).toEqual({
      id: 1,
      ...changed,
    });
    expect((await list()).map(({ title }) => title)).toEqual([
      "Nights",
      "Weight",
    ]);
  });

  it("puts the charts in the order asked and refuses an incomplete one", async () => {
    await create(SLEEP);
    await create(WEIGHT);

    const answer = await request(api.server)
      .put(`${CHARTS}/order`)
      .send({ chartIds: [2, 1] })
      .expect(200);
    expect(
      parseBody(answer, statisticsChartsResponseSchema).charts.map(
        ({ id }) => id,
      ),
    ).toEqual([2, 1]);

    const { error } = parseBody(
      await request(api.server)
        .put(`${CHARTS}/order`)
        .send({ chartIds: [1] })
        .expect(400),
      apiErrorResponseSchema,
    );
    expect(error.issues).toEqual([
      { path: "chartIds", message: "must name every chart exactly once" },
    ]);
    expect((await list()).map(({ id }) => id)).toEqual([2, 1]);
  });

  it("deletes a chart", async () => {
    await create(SLEEP);
    await request(api.server).delete(`${CHARTS}/1`).expect(204);

    expect(await list()).toEqual([]);
  });

  it("does not know a chart that was never stored", async () => {
    await request(api.server).put(`${CHARTS}/9`).send(SLEEP).expect(404);
    await request(api.server).delete(`${CHARTS}/9`).expect(404);
  });

  it.each<[string, object, string]>([
    [
      "an unknown series",
      { series: ["naps"] },
      "series.0: must be a known series",
    ],
    ["no series", { series: [] }, "series: "],
    [
      "five series",
      {
        series: [
          "deepSleep",
          "lightSleep",
          "remSleep",
          "awakeTime",
          "sleepDuration",
        ],
      },
      "series: ",
    ],
    [
      "sleep counted twice",
      { series: ["sleepDuration", "deepSleep"] },
      "series: must be parts of one whole",
    ],
    [
      "one series to stack",
      { series: ["deepSleep"] },
      "series: must hold between 2 and 4 series",
    ],
    [
      "the same series twice",
      { series: ["deepSleep", "deepSleep"] },
      "series: must name each series once",
    ],
    [
      "bars of two units",
      { type: "bars", series: ["steps", "coffee"] },
      "series: must share one unit for bars: lines show different units",
    ],
    [
      "bars of the weight",
      { type: "bars", series: ["weight"] },
      "series: must not hold a series that never comes near zero for bars: lines show it",
    ],
    [
      "an area of two units",
      { type: "area", series: ["steps", "coffee"] },
      "series: must share one unit for an area chart",
    ],
    [
      "an area of the resting heart rate",
      { type: "area", series: ["restingHeartRate"] },
      "series: must not hold a series that never comes near zero",
    ],
    [
      "an area of three series",
      { type: "area", series: ["sleepScore", "stress", "bodyBattery"] },
      "series: must hold between 1 and 2 series",
    ],
    ["an unknown type", { type: "pie" }, "type: "],
    ["an unknown period", { days: 60 }, "days: "],
    ["an empty title", { title: "  " }, "title: "],
    ["a title too long", { title: "a".repeat(61) }, "title: "],
    ["a field of its own", { position: 3 }, ": "],
  ])("refuses %s and stores nothing", async (_, change, reason) => {
    const issues = await refusal({ ...SLEEP, ...change });

    expect(issues).toHaveLength(1);
    expect(issues[0]).toContain(reason);
    expect(await list()).toEqual([]);
  });

  it("keeps the stored chart when a change is refused", async () => {
    await create(SLEEP);
    await request(api.server)
      .put(`${CHARTS}/1`)
      .send({ ...SLEEP, series: ["steps", "coffee"] })
      .expect(400);

    expect(await list()).toEqual([{ id: 1, ...SLEEP }]);
  });
});
