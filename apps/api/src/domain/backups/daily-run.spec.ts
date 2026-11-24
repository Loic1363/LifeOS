import { describe, expect, it } from "vitest";
import { nextDailyRun, readBackupTime } from "./daily-run.js";

const HALF_PAST_THREE = 3 * 60 + 30;

describe("the time of the daily backup", () => {
  it("reads a 24-hour time", () => {
    expect(readBackupTime("03:30")).toBe(HALF_PAST_THREE);
    expect(readBackupTime(" 23:59 ")).toBe(23 * 60 + 59);
    expect(readBackupTime("3:30")).toBeNull();
    expect(readBackupTime("24:00")).toBeNull();
    expect(readBackupTime("")).toBeNull();
  });

  it.each([
    ["2026-11-24T01:00:00Z", "Europe/Brussels", "2026-11-24T02:30:00.000Z"],
    ["2026-11-24T02:30:00Z", "Europe/Brussels", "2026-11-25T02:30:00.000Z"],
    ["2026-07-01T00:00:00Z", "Europe/Brussels", "2026-07-01T01:30:00.000Z"],
    ["2026-03-28T03:00:00Z", "Europe/Brussels", "2026-03-29T01:30:00.000Z"],
    ["2026-11-24T05:00:00Z", "UTC", "2026-11-25T03:30:00.000Z"],
  ])("after %s in %s comes %s", (now, zone, next) => {
    expect(
      nextDailyRun(new Date(now), HALF_PAST_THREE, zone).toISOString(),
    ).toBe(next);
  });
});
