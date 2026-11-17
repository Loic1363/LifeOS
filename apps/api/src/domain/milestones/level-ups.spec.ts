import { describe, expect, it } from "vitest";
import {
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  type LevelUp,
  type XpEntry,
  newLevelUps,
  totalXpOf,
} from "./level-ups.js";

function entry(day: number, xp: number): XpEntry {
  return { date: unsafeCalendarDate(2026, 11, day), xp };
}

function summary(levelUps: readonly LevelUp[]) {
  return levelUps.map((levelUp) => [
    levelUp.level,
    levelUp.newStage,
    formatCalendarDate(levelUp.date),
    levelUp.totalXp,
  ]);
}

describe("totalXpOf", () => {
  it("adds every entry", () => {
    expect(totalXpOf([entry(1, 84), entry(2, 50), entry(3, 0)])).toBe(134);
    expect(totalXpOf([])).toBe(0);
  });
});

describe("newLevelUps", () => {
  it("dates a level-up on the day whose experience crossed the threshold", () => {
    const entries = [entry(1, 100), entry(2, 100), entry(3, 100)];
    expect(summary(newLevelUps(entries, []))).toEqual([
      [2, null, "2026-11-03", 300],
    ]);
  });

  it("replays in date order whatever the order of the entries", () => {
    const entries = [entry(3, 100), entry(1, 100), entry(2, 100)];
    expect(summary(newLevelUps(entries, []))).toEqual([
      [2, null, "2026-11-03", 300],
    ]);
  });

  it("records every level crossed by one large entry, with the stage change", () => {
    expect(summary(newLevelUps([entry(5, 1600)], []))).toEqual([
      [2, null, "2026-11-05", 1600],
      [3, null, "2026-11-05", 1600],
      [4, 2, "2026-11-05", 1600],
    ]);
  });

  it("counts tier experience and daily experience alike", () => {
    const entries = [entry(1, 84), entry(1, 200)];
    expect(summary(newLevelUps(entries, []))).toEqual([
      [2, null, "2026-11-01", 284],
    ]);
  });

  it("leaves the recorded level-ups alone and adds only the new ones", () => {
    const recorded: LevelUp[] = [
      {
        level: 2,
        newStage: null,
        date: unsafeCalendarDate(2026, 11, 3),
        totalXp: 300,
      },
    ];
    const entries = [
      entry(1, 100),
      entry(2, 100),
      entry(3, 100),
      entry(8, 500),
    ];
    expect(summary(newLevelUps(entries, recorded))).toEqual([
      [3, null, "2026-11-08", 800],
    ]);
  });

  it("never dates a new level-up before the last recorded one", () => {
    const recorded: LevelUp[] = [
      {
        level: 2,
        newStage: null,
        date: unsafeCalendarDate(2026, 11, 9),
        totalXp: 300,
      },
    ];
    const entries = [entry(1, 400), entry(2, 400)];
    expect(summary(newLevelUps(entries, recorded))).toEqual([
      [3, null, "2026-11-09", 800],
    ]);
  });

  it("gives nothing when no threshold is crossed", () => {
    expect(newLevelUps([entry(1, 249)], [])).toEqual([]);
  });
});
