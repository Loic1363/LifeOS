import { describe, expect, it } from "vitest";
import { day, samplePlan } from "../../../test/plan-samples.js";
import { formatIssuePath } from "../validation/issue.js";
import {
  type PlanDraft,
  createPlanDetails,
  lastActiveDay,
  statusOf,
} from "./plan.js";
import { PLAN_PRESETS } from "./plan-presets.js";
import {
  type RhythmDraft,
  createRhythm,
  intervalDays,
  sameOccurrenceDates,
} from "./plan-rhythm.js";

const EVERY_TEN_DAYS: RhythmDraft = {
  kind: "interval",
  every: 10,
  unit: "days",
  toleranceDays: 3,
};

function draft(changes: Partial<PlanDraft> = {}): PlanDraft {
  return {
    category: "home",
    name: "Vacuum",
    link: null,
    rhythm: EVERY_TEN_DAYS,
    targetKm: null,
    ...changes,
  };
}

function refusedPaths(changes: Partial<PlanDraft>): readonly string[] {
  const result = createPlanDetails(draft(changes));
  return result.ok
    ? []
    : result.issues.map((issue) => formatIssuePath(issue.path));
}

describe("createPlanDetails", () => {
  it("keeps a valid plan, its name trimmed", () => {
    const result = createPlanDetails(draft({ name: "  Vacuum " }));
    expect(result.ok && result.value).toEqual({
      category: "home",
      name: "Vacuum",
      link: null,
      rhythm: EVERY_TEN_DAYS,
      targetKm: null,
    });
  });

  it("refuses an empty or long name and an unknown category", () => {
    expect(refusedPaths({ name: " " })).toEqual(["name"]);
    expect(refusedPaths({ name: "x".repeat(61) })).toEqual(["name"]);
    expect(refusedPaths({ category: "garden" })).toEqual(["category"]);
  });

  it("links a gym plan to a routine, a series plan to a series and a reading plan to a book only", () => {
    const weekly: RhythmDraft = {
      kind: "weekdays",
      weekdays: [2],
      startTime: "19:00",
      endTime: "20:00",
    };
    const gym = createPlanDetails(
      draft({
        category: "gym",
        rhythm: weekly,
        link: { kind: "routine", id: 4 },
      }),
    );
    expect(gym.ok && gym.value.link).toEqual({ kind: "routine", id: 4 });
    expect(
      refusedPaths({
        category: "gym",
        rhythm: weekly,
        link: { kind: "book", id: 4 },
      }),
    ).toEqual(["link.kind"]);
    expect(refusedPaths({ link: { kind: "routine", id: 4 } })).toEqual([
      "link.kind",
    ]);
    expect(
      refusedPaths({
        category: "series",
        rhythm: { kind: "goal", period: "week", unit: "episodes", amount: 5 },
        link: { kind: "series", id: 0 },
      }),
    ).toEqual(["link.id"]);
  });

  it("gives a distance to a scheduled running plan only", () => {
    const saturday: RhythmDraft = {
      kind: "weekdays",
      weekdays: [6],
      startTime: null,
      endTime: null,
    };
    const run = createPlanDetails(
      draft({ category: "running", rhythm: saturday, targetKm: 8 }),
    );
    expect(run.ok && run.value.targetKm).toBe(8);
    expect(refusedPaths({ targetKm: 8 })).toEqual(["targetKm"]);
    expect(
      refusedPaths({ category: "running", rhythm: saturday, targetKm: 8.25 }),
    ).toEqual(["targetKm"]);
    expect(
      refusedPaths({
        category: "running",
        rhythm: { kind: "goal", period: "week", unit: "runs", amount: 3 },
        targetKm: 8,
      }),
    ).toEqual(["targetKm"]);
  });
});

function rhythmPaths(
  rhythm: RhythmDraft,
  category: "home" | "gym" | "running" | "reading" | "series" = "home",
): readonly string[] {
  const result = createRhythm(rhythm, category);
  return result.ok
    ? []
    : result.issues.map((issue) => formatIssuePath(issue.path));
}

describe("createRhythm", () => {
  it("orders the weekdays, drops doubles and reads the time window", () => {
    const result = createRhythm(
      {
        kind: "weekdays",
        weekdays: [4, 2, 4],
        startTime: "19:00",
        endTime: "20:00",
      },
      "gym",
    );
    expect(result.ok && result.value).toEqual({
      kind: "weekdays",
      weekdays: [2, 4],
      startMinute: 1140,
      endMinute: 1200,
    });
  });

  it("refuses no weekday, a weekday outside 1 to 7 and a window that does not run forward", () => {
    const weekdays = (
      days: readonly number[],
      startTime: string | null = null,
      endTime: string | null = null,
    ): RhythmDraft => ({
      kind: "weekdays",
      weekdays: days,
      startTime,
      endTime,
    });
    expect(rhythmPaths(weekdays([]))).toEqual(["rhythm.weekdays"]);
    expect(rhythmPaths(weekdays([0]))).toEqual(["rhythm.weekdays"]);
    expect(rhythmPaths(weekdays([8]))).toEqual(["rhythm.weekdays"]);
    expect(rhythmPaths(weekdays([2], "20:00", "19:00"))).toEqual([
      "rhythm.endTime",
    ]);
    expect(rhythmPaths(weekdays([2], null, "19:00"))).toEqual([
      "rhythm.endTime",
    ]);
    expect(rhythmPaths(weekdays([2], "25:00"))).toEqual(["rhythm.startTime"]);
  });

  it("keeps the tolerance below half the days between two occurrences", () => {
    const every = (count: number, toleranceDays: number): RhythmDraft => ({
      kind: "interval",
      every: count,
      unit: "days",
      toleranceDays,
    });
    expect(rhythmPaths(every(10, 4))).toEqual([]);
    expect(rhythmPaths(every(10, 5))).toEqual(["rhythm.toleranceDays"]);
    expect(rhythmPaths(every(1, 0))).toEqual(["rhythm.every"]);
    expect(rhythmPaths(every(366, 0))).toEqual(["rhythm.every"]);
    expect(
      rhythmPaths({
        kind: "interval",
        every: 2,
        unit: "months",
        toleranceDays: 0,
      }),
    ).toEqual(["rhythm.unit"]);
    expect(
      intervalDays({
        kind: "interval",
        every: 3,
        unit: "weeks",
        toleranceDays: 0,
      }),
    ).toBe(21);
  });

  it("takes a day of the month from 1 to 31 with a tolerance of 13 days at most", () => {
    const monthly = (
      dayOfMonth: number,
      toleranceDays: number,
    ): RhythmDraft => ({
      kind: "monthly",
      dayOfMonth,
      toleranceDays,
    });
    expect(rhythmPaths(monthly(31, 13))).toEqual([]);
    expect(rhythmPaths(monthly(32, 0))).toEqual(["rhythm.dayOfMonth"]);
    expect(rhythmPaths(monthly(1, 14))).toEqual(["rhythm.toleranceDays"]);
  });

  it("gives each category the shapes and units of its own", () => {
    const goal = (unit: string, amount: number): RhythmDraft => ({
      kind: "goal",
      period: "week",
      unit,
      amount,
    });
    expect(rhythmPaths(goal("pages", 100), "reading")).toEqual([]);
    expect(rhythmPaths(goal("books", 2), "reading")).toEqual([]);
    expect(rhythmPaths(goal("episodes", 5), "series")).toEqual([]);
    expect(rhythmPaths(goal("kilometres", 20.5), "running")).toEqual([]);
    expect(rhythmPaths(goal("runs", 3), "running")).toEqual([]);
    expect(rhythmPaths(goal("pages", 100), "series")).toEqual(["rhythm.unit"]);
    expect(rhythmPaths(goal("pages", 100), "home")).toEqual(["rhythm.kind"]);
    expect(rhythmPaths(goal("pages", 100), "gym")).toEqual(["rhythm.kind"]);
    expect(rhythmPaths(EVERY_TEN_DAYS, "reading")).toEqual(["rhythm.kind"]);
    expect(rhythmPaths(goal("pages", 0), "reading")).toEqual(["rhythm.amount"]);
    expect(rhythmPaths(goal("pages", 2.5), "reading")).toEqual([
      "rhythm.amount",
    ]);
    expect(rhythmPaths(goal("kilometres", 20.55), "running")).toEqual([
      "rhythm.amount",
    ]);
    expect(
      rhythmPaths(
        { kind: "goal", period: "year", unit: "pages", amount: 10 },
        "reading",
      ),
    ).toEqual(["rhythm.period"]);
  });
});

describe("sameOccurrenceDates", () => {
  it("tells a change of dates or amount from a change of time window", () => {
    const tuesday = {
      kind: "weekdays",
      weekdays: [2],
      startMinute: 1140,
      endMinute: 1200,
    } as const;
    expect(
      sameOccurrenceDates(tuesday, { ...tuesday, startMinute: 1080 }),
    ).toBe(true);
    expect(sameOccurrenceDates(tuesday, { ...tuesday, weekdays: [2, 4] })).toBe(
      false,
    );
    expect(
      sameOccurrenceDates(
        { kind: "interval", every: 2, unit: "weeks", toleranceDays: 3 },
        { kind: "interval", every: 14, unit: "days", toleranceDays: 3 },
      ),
    ).toBe(true);
    expect(
      sameOccurrenceDates(
        { kind: "goal", period: "week", unit: "pages", amount: 100 },
        { kind: "goal", period: "week", unit: "pages", amount: 120 },
      ),
    ).toBe(false);
    expect(
      sameOccurrenceDates(tuesday, {
        kind: "monthly",
        dayOfMonth: 1,
        toleranceDays: 3,
      }),
    ).toBe(false);
  });
});

describe("the life of a plan", () => {
  it("is active, paused or archived", () => {
    expect(statusOf(samplePlan())).toBe("active");
    expect(statusOf(samplePlan({ pausedOn: day("2026-12-10") }))).toBe(
      "paused",
    );
    expect(
      statusOf(
        samplePlan({
          pausedOn: day("2026-12-10"),
          archivedOn: day("2026-12-12"),
        }),
      ),
    ).toBe("archived");
  });

  it("ends the day before it was paused or archived, whichever came first", () => {
    expect(lastActiveDay(samplePlan())).toBeNull();
    expect(
      lastActiveDay(
        samplePlan({
          pausedOn: day("2026-12-10"),
          archivedOn: day("2026-12-12"),
        }),
      ),
    ).toEqual(day("2026-12-09"));
  });
});

describe("the presets", () => {
  it("are four valid home plans with the rhythms of the home tasks", () => {
    expect(
      PLAN_PRESETS.map((preset) => [preset.key, preset.name, preset.rhythm]),
    ).toEqual([
      [
        "tidy-the-room",
        "Tidy the room",
        { kind: "interval", every: 10, unit: "days", toleranceDays: 3 },
      ],
      [
        "vacuum",
        "Vacuum",
        { kind: "interval", every: 17, unit: "days", toleranceDays: 3 },
      ],
      [
        "clean",
        "Clean",
        { kind: "interval", every: 14, unit: "days", toleranceDays: 3 },
      ],
      [
        "change-the-sheets",
        "Change the sheets",
        { kind: "monthly", dayOfMonth: 1, toleranceDays: 3 },
      ],
    ]);
    for (const preset of PLAN_PRESETS) {
      expect(preset.category).toBe("home");
      expect(preset.rhythm.kind === "goal").toBe(false);
    }
  });
});
