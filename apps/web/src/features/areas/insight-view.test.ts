import type { AreaInsightsResponse, Insight } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { chartInsightOf } from "./insight-view";

const RECORD: Insight = {
  text: "79 last night, your best in 15 nights",
  parts: [
    { text: "79", figure: true },
    { text: " last night, your best in 15 nights", figure: false },
  ],
  tone: "good",
  rule: "record",
  period: { kind: "day", key: "2026-11-16" },
};

const WEEK_RECORD: Insight = {
  ...RECORD,
  text: "30 reps last week, your best in 8 weeks",
  parts: [
    { text: "30", figure: true },
    { text: " reps last week, your best in 8 weeks", figure: false },
  ],
  period: { kind: "week", key: "2026-W46" },
};

const SLEEP: AreaInsightsResponse = {
  area: "sleep",
  date: "2026-11-16",
  charts: [
    { chart: "sleepScore", exerciseId: null, insight: RECORD },
    { chart: "sleepStages", exerciseId: null, insight: null },
  ],
};

const GYM: AreaInsightsResponse = {
  area: "gym",
  date: "2026-11-16",
  charts: [
    { chart: "gymVolume", exerciseId: 1, insight: null },
    { chart: "gymVolume", exerciseId: 4, insight: WEEK_RECORD },
  ],
};

describe("chartInsightOf", () => {
  it("gives the parts, the tone and the marked day of a chart", () => {
    expect(chartInsightOf(SLEEP, "sleepScore")).toEqual({
      insight: { parts: RECORD.parts, tone: "good" },
      markedKey: "2026-11-16",
      markedDate: new Date(2026, 10, 16),
    });
  });

  it("marks a week by its key only", () => {
    expect(chartInsightOf(GYM, "gymVolume", 4)).toEqual({
      insight: { parts: WEEK_RECORD.parts, tone: "good" },
      markedKey: "2026-W46",
      markedDate: undefined,
    });
  });

  it("is nothing for a chart without a sentence, an unknown chart or no answer", () => {
    expect(chartInsightOf(SLEEP, "sleepStages")).toBeUndefined();
    expect(chartInsightOf(SLEEP, "steps")).toBeUndefined();
    expect(chartInsightOf(undefined, "sleepScore")).toBeUndefined();
  });

  it("picks the sentence of the exercise asked", () => {
    expect(chartInsightOf(GYM, "gymVolume", 1)).toBeUndefined();
    expect(chartInsightOf(GYM, "gymVolume", 9)).toBeUndefined();
    expect(chartInsightOf(GYM, "gymVolume")).toBeUndefined();
  });
});
