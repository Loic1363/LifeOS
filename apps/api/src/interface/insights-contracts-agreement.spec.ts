import {
  INSIGHT_AREAS as CONTRACT_AREAS,
  INSIGHT_CHARTS as CONTRACT_CHARTS,
  INSIGHT_CHARTS_BY_AREA,
  INSIGHT_AVERAGE_PERIODS,
  INSIGHT_HISTORY_DAYS,
  INSIGHT_HISTORY_WEEKS,
  INSIGHT_NIGHT_SECONDS,
  INSIGHT_PERIOD_KINDS,
  INSIGHT_RULES,
  INSIGHT_SENTENCE_MAX_LENGTH,
  INSIGHT_TONES,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { FakeDayLogRepository } from "../../test/fake-day-log-repository.js";
import { FakeGarminRecordRepository } from "../../test/fake-garmin-records.js";
import { FakeGoalsRepository } from "../../test/fake-goals-repository.js";
import { FakeGymRepository } from "../../test/fake-gym-repository.js";
import { FixedClock } from "../../test/fixed-clock.js";
import { GetAreaInsights } from "../application/insights/get-area-insights.js";
import { FACT_RULES } from "../domain/insights/fact.js";
import {
  INSIGHT_AREAS,
  INSIGHT_CHARTS,
} from "../domain/insights/insight-charts.js";
import {
  AVERAGE_PERIODS,
  HISTORY_DAYS,
  HISTORY_WEEKS,
  SENTENCE_MAX_LENGTH,
  SLEEP_CAP_SECONDS,
  SLEEP_MAXIMUM_SECONDS,
  SLEEP_MINIMUM_SECONDS,
} from "../domain/insights/insight-thresholds.js";
import { TONES } from "../domain/insights/metric.js";

describe("insight contracts and domain", () => {
  it("name the same areas, charts, tones and rules", () => {
    expect(CONTRACT_AREAS).toEqual(INSIGHT_AREAS);
    expect(CONTRACT_CHARTS).toEqual(INSIGHT_CHARTS);
    expect(INSIGHT_TONES).toEqual(TONES);
    expect(INSIGHT_RULES).toEqual(FACT_RULES);
    expect(INSIGHT_PERIOD_KINDS).toEqual(["day", "week"]);
  });

  it("agree on the sentence length and the history read", () => {
    expect(INSIGHT_SENTENCE_MAX_LENGTH).toBe(SENTENCE_MAX_LENGTH);
    expect(INSIGHT_HISTORY_DAYS).toBe(HISTORY_DAYS);
    expect(INSIGHT_HISTORY_WEEKS).toBe(HISTORY_WEEKS);
  });

  it("agree on the periods and the nights an average counts", () => {
    expect(INSIGHT_AVERAGE_PERIODS).toBe(AVERAGE_PERIODS);
    expect(INSIGHT_NIGHT_SECONDS).toEqual({
      minimum: SLEEP_MINIMUM_SECONDS,
      maximum: SLEEP_MAXIMUM_SECONDS,
      cap: SLEEP_CAP_SECONDS,
    });
  });

  it("list the same charts for each area, gym depending on the exercises", async () => {
    const getAreaInsights = new GetAreaInsights(
      {
        dayLogs: new FakeDayLogRepository(),
        garminRecords: new FakeGarminRecordRepository(),
        goals: new FakeGoalsRepository(),
        gym: new FakeGymRepository(),
      },
      new FixedClock(new Date("2026-11-16T11:00:00Z")),
    );

    for (const area of INSIGHT_AREAS.filter((each) => each !== "gym")) {
      const view = await getAreaInsights.execute(area, "en");
      expect(view.charts.map((chart) => chart.chart)).toEqual(
        INSIGHT_CHARTS_BY_AREA[area],
      );
    }
    expect(INSIGHT_CHARTS_BY_AREA.gym).toEqual(["gymVolume"]);
  });
});
