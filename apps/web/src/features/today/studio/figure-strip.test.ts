import type {
  AlcoholFreeStretchResponse,
  DaySummary,
  GarminDay,
  WeeklyTargetsResponse,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { englishWording } from "../../../style";
import type { KpiCardProps } from "../../../ui";
import { sparklineValues, stripCells, stretchUnits } from "./figure-strip";

const KPIS: readonly KpiCardProps[] = [
  { label: "Weight", marker: "body", value: "84.4", unit: "kg" },
  { label: "Sleep score", marker: "sleep", value: "83" },
  { label: "Steps", marker: "activity", value: "8,412", comparison: "so far" },
  { label: "Resting heart rate", marker: "heart", value: "–", unit: "bpm" },
  { label: "Mood", marker: "neutral", value: "4" },
];

const START = "2026-12-20T08:00:00.000Z";
const NOW = new Date("2026-12-26T12:12:00.000Z");

const STRETCH: AlcoholFreeStretchResponse = {
  state: "counting",
  currentStretchStart: START,
  longestStretch: { start: START, end: null },
} as AlcoholFreeStretchResponse;

function targets(runningGoal: number): WeeklyTargetsResponse {
  return {
    isoWeek: "2026-W52",
    from: "2026-12-21",
    to: "2026-12-27",
    through: "2026-12-26",
    targets: [
      { key: "gym", amount: 2, target: 3 },
      { key: "englishEpisodes", amount: 3, target: 5 },
      { key: "reading", amount: 64, target: 100 },
      { key: "alcoholFreeDays", amount: 5, target: 5 },
      { key: "running", amount: 12.4, target: runningGoal },
    ],
    drinks: { count: 2, limit: 7 },
  };
}

describe("stripCells", () => {
  it("lines up the four measured figures, the stretch and the weekly targets", () => {
    const cells = stripCells(
      { kpis: KPIS, stretch: STRETCH, targets: targets(20), now: NOW },
      englishWording,
    );
    expect(cells.map((cell) => cell.label)).toEqual([
      "Weight",
      "Sleep score",
      "Steps",
      "Resting HR",
      "Alcohol-free",
      "Gym",
      "English",
      "Reading",
      "Dry days",
      "Running",
    ]);
    expect(cells[0]).toMatchObject({ value: "84.4", unit: "kg" });
    expect(cells[3]).toMatchObject({ value: "–", unit: null });
    expect(cells[4]).toMatchObject({ kind: "stretch", text: "6 d 4 h" });
    expect(cells[5]).toMatchObject({
      kind: "target",
      area: "gym",
      value: "2",
      rest: "/ 3 sessions",
      fraction: 2 / 3,
    });
    expect(cells[8]).toMatchObject({ rest: "/ 5 days", fraction: 1 });
    expect(cells[9]).toMatchObject({
      area: "activity",
      value: "12.4",
      rest: "/ 20 km",
    });
  });

  it("leaves running out when its goal is not above 0", () => {
    const cells = stripCells(
      { kpis: KPIS, stretch: STRETCH, targets: targets(0), now: NOW },
      englishWording,
    );
    expect(cells.map((cell) => cell.key)).not.toContain("running");
    expect(cells).toHaveLength(9);
  });

  it("shows the existing dash for every missing value", () => {
    const cells = stripCells(
      { kpis: [], stretch: undefined, targets: undefined, now: NOW },
      englishWording,
    );
    expect(cells.map((cell) => [cell.kind, cell.label])).toEqual([
      ["stretch", "Alcohol-free"],
      ["target", "Gym"],
      ["target", "English"],
      ["target", "Reading"],
      ["target", "Dry days"],
    ]);
    expect(cells[0]).toMatchObject({ text: "–", units: [] });
    expect(cells[1]).toMatchObject({ value: "–", fraction: null });
  });
});

describe("stretchUnits", () => {
  it("keeps the two largest units, each with its own key so a change slides in", () => {
    expect(
      stretchUnits(STRETCH, NOW, englishWording).map(({ key, amount }) => [
        key,
        amount,
      ]),
    ).toEqual([
      ["d", "6"],
      ["h", "4"],
    ]);
    expect(
      stretchUnits(
        STRETCH,
        new Date("2026-12-20T10:15:00.000Z"),
        englishWording,
      ).map(({ text }) => text),
    ).toEqual(["2 h", "15 min"]);
  });
});

describe("sparklineValues", () => {
  const summary = (date: string, weightKg: number | null, estimated = false) =>
    ({
      date,
      weightKg,
      weightEstimated: estimated,
    }) as DaySummary;
  const garmin = (date: string, steps: number | null) =>
    ({
      date,
      steps,
      restingHeartRate: 52,
      sleep: { score: 80 },
    }) as GarminDay;

  it("takes real weigh-ins up to the day shown, oldest first", () => {
    expect(
      sparklineValues("body", {
        summaries: [
          summary("2026-12-24", 85),
          summary("2026-12-22", 85.4),
          summary("2026-12-23", 85.1, true),
          summary("2026-12-25", null),
          summary("2026-12-27", 84),
        ],
        garminDays: undefined,
        through: "2026-12-26",
        days: 14,
      }),
    ).toEqual([85.4, 85]);
  });

  it("takes the latest days of Garmin, at most the number asked", () => {
    const days = ["2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26"].map(
      (date, index) => garmin(date, index === 1 ? null : 1000 * (index + 1)),
    );
    expect(
      sparklineValues("activity", {
        summaries: undefined,
        garminDays: days,
        through: "2026-12-26",
        days: 3,
      }),
    ).toEqual([3000, 4000]);
    expect(
      sparklineValues("heart", {
        summaries: undefined,
        garminDays: days,
        through: "2026-12-26",
        days: 2,
      }),
    ).toEqual([52, 52]);
    expect(
      sparklineValues("sleep", {
        summaries: undefined,
        garminDays: undefined,
        through: "2026-12-26",
        days: 14,
      }),
    ).toEqual([]);
  });
});
