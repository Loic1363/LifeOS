import type { RecordsResponse } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  ONE_COLUMN_RECORDS,
  WEAKEST_RECORDS_SHOWN,
  sourceRecordHighlights,
  sourceRecords,
} from "./source-records";
import { englishWording } from "../../../style";

const TODAY = "2026-12-01";

const RECORDS: RecordsResponse = {
  longestRun: { activityId: 7, date: "2026-11-29", distanceM: 10000 },
  bestSleep: { date: "2026-11-23", score: 88 },
  longestStreak: { days: 55 },
  lowestWeight: { date: "2026-11-30", weightKg: 101 },
  mostSteps: { date: "2026-11-15", steps: 23180 },
  bestRunningWeek: { date: "2026-11-29", distanceM: 26100 },
  mostGymSessions: { date: "2026-11-22", sessions: 4 },
};

const NONE: RecordsResponse = {
  longestRun: null,
  bestSleep: null,
  longestStreak: null,
  lowestWeight: null,
  mostSteps: null,
  bestRunningWeek: null,
  mostGymSessions: null,
};

describe("sourceRecordHighlights", () => {
  it("lists the six records, the most recent first, the same day in the order of the list", () => {
    expect(
      sourceRecordHighlights(RECORDS, TODAY, englishWording).map((item) => [
        item.title,
        item.value,
        item.detail,
      ]),
    ).toEqual([
      ["Lowest weight", "101 kg", "Mon 30 Nov"],
      ["Longest run", "10 km", "Sun 29 Nov"],
      ["Best running week", "26.1 km", "Sun 29 Nov"],
      ["Best sleep, 30 nights", "88", "Mon 23 Nov"],
      ["Gym sessions, best week", "4", "Sun 22 Nov"],
      ["Most steps in a day", "23,180", "Sun 15 Nov"],
    ]);
  });

  it("leaves out the lowest weight on the day it is set, and the next record takes its place", () => {
    const records = {
      ...RECORDS,
      lowestWeight: { date: TODAY, weightKg: 100.6 },
    };

    expect(
      sourceRecordHighlights(records, TODAY, englishWording).map(
        (item) => item.title,
      ),
    ).toEqual([
      "Longest run",
      "Best running week",
      "Best sleep, 30 nights",
      "Gym sessions, best week",
      "Most steps in a day",
    ]);
    expect(
      sourceRecords(records, TODAY, "narrow", englishWording).highlights.map(
        (item) => item.title,
      ),
    ).toEqual(["Longest run", "Best running week"]);
  });

  it("keeps the thresholds of the weak records in one place: 3 gym sessions and 5 km", () => {
    expect(WEAKEST_RECORDS_SHOWN).toEqual({
      gymSessionsInBestWeek: 3,
      bestRunningWeekM: 5000,
    });
  });

  it("hides a best gym week below 3 sessions, and the next record takes its row", () => {
    for (const sessions of [1, 2]) {
      const titles = sourceRecordHighlights(
        { ...RECORDS, mostGymSessions: { date: "2026-11-22", sessions } },
        TODAY,
        englishWording,
      ).map((item) => item.title);

      expect(titles).toEqual([
        "Lowest weight",
        "Longest run",
        "Best running week",
        "Best sleep, 30 nights",
        "Most steps in a day",
      ]);
    }
  });

  it("shows a best gym week of exactly 3 sessions", () => {
    const gym = sourceRecordHighlights(
      { ...NONE, mostGymSessions: { date: "2026-11-22", sessions: 3 } },
      TODAY,
      englishWording,
    );

    expect(gym.map((item) => [item.title, item.value])).toEqual([
      ["Gym sessions, best week", "3"],
    ]);
  });

  it("hides a best running week below 5 km, and the next record takes its row", () => {
    const records = {
      ...RECORDS,
      bestRunningWeek: { date: "2026-11-29", distanceM: 4999 },
    };

    expect(
      sourceRecordHighlights(records, TODAY, englishWording).map(
        (item) => item.title,
      ),
    ).toEqual([
      "Lowest weight",
      "Longest run",
      "Best sleep, 30 nights",
      "Gym sessions, best week",
      "Most steps in a day",
    ]);
    expect(
      sourceRecords(
        { ...records, lowestWeight: { date: TODAY, weightKg: 100.6 } },
        TODAY,
        "narrow",
        englishWording,
      ).highlights.map((item) => item.title),
    ).toEqual(["Longest run", "Best sleep, 30 nights"]);
  });

  it("shows a best running week of exactly 5 km", () => {
    const running = sourceRecordHighlights(
      { ...NONE, bestRunningWeek: { date: "2026-11-29", distanceM: 5000 } },
      TODAY,
      englishWording,
    );

    expect(running.map((item) => [item.title, item.value])).toEqual([
      ["Best running week", "5 km"],
    ]);
  });

  it("hides both weak records together and keeps every other record", () => {
    expect(
      sourceRecordHighlights(
        {
          ...RECORDS,
          bestRunningWeek: { date: "2026-11-29", distanceM: 3200 },
          mostGymSessions: { date: "2026-11-22", sessions: 1 },
        },
        TODAY,
        englishWording,
      ).map((item) => item.title),
    ).toEqual([
      "Lowest weight",
      "Longest run",
      "Best sleep, 30 nights",
      "Most steps in a day",
    ]);
  });

  it("shows the lowest weight again once its day is past", () => {
    const [first] = sourceRecordHighlights(
      { ...NONE, lowestWeight: { date: TODAY, weightKg: 100.6 } },
      "2026-12-02",
      englishWording,
    );

    expect(first?.title).toBe("Lowest weight");
    expect(first?.detail).toBe("Tue 1 Dec");
  });

  it("leaves out the logging streak and the alcohol-free stretch, which the hero already shows", () => {
    const titles = sourceRecordHighlights(RECORDS, TODAY, englishWording).map(
      (item) => item.title,
    );

    expect(titles).not.toContain("Longest logging streak");
    expect(titles.join(" ")).not.toMatch(/alcohol/i);
  });

  it("dates a record set today like the others, and one of another year with its year", () => {
    const [today] = sourceRecordHighlights(
      { ...NONE, mostSteps: { date: TODAY, steps: 30001 } },
      TODAY,
      englishWording,
    );
    const [lastYear] = sourceRecordHighlights(
      { ...NONE, lowestWeight: { date: "2025-12-20", weightKg: 98.6 } },
      TODAY,
      englishWording,
    );

    expect(today?.detail).toBe("Tue 1 Dec");
    expect(lastYear?.detail).toBe("20 Dec 2025");
  });

  it("marks each record with the color of its area", () => {
    expect(
      sourceRecordHighlights(RECORDS, TODAY, englishWording).map((item) => [
        item.key,
        item.marker,
      ]),
    ).toEqual([
      ["lowest-weight", "body"],
      ["longest-run", "activity"],
      ["best-running-week", "activity"],
      ["best-sleep", "sleep"],
      ["most-gym-sessions", "gym"],
      ["most-steps", "activity"],
    ]);
  });

  it("is empty while the records load and without any record", () => {
    expect(sourceRecordHighlights(undefined, TODAY, englishWording)).toEqual(
      [],
    );
    expect(sourceRecordHighlights(NONE, TODAY, englishWording)).toEqual([]);
  });
});

describe("sourceRecords", () => {
  it("offers every record to the free space of the wide layout", () => {
    const records = sourceRecords(RECORDS, TODAY, "wide", englishWording);

    expect(records.fit).toBe("space");
    expect(records.highlights).toHaveLength(6);
  });

  it("keeps the two most recent records in one column", () => {
    for (const span of ["regular", "narrow"] as const) {
      const records = sourceRecords(RECORDS, TODAY, span, englishWording);

      expect(records.fit).toBe("all");
      expect(records.highlights.map((item) => item.title)).toEqual([
        "Lowest weight",
        "Longest run",
      ]);
    }
    expect(ONE_COLUMN_RECORDS).toBe(2);
  });
});
