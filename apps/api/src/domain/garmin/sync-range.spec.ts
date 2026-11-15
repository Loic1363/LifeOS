import { describe, expect, it } from "vitest";
import {
  formatCalendarDate,
  unsafeCalendarDate,
} from "../calendar/calendar-date.js";
import {
  GARMIN_HISTORY_START,
  RESYNC_OVERLAP_DAYS,
  type DateRange,
  chunkRange,
  syncRange,
} from "./sync-range.js";

const TODAY = unsafeCalendarDate(2026, 11, 13);

function text(range: DateRange): string {
  return `${formatCalendarDate(range.from)}..${formatCalendarDate(range.to)}`;
}

describe("syncRange", () => {
  it("starts the first sync at the first day of Garmin history", () => {
    expect(formatCalendarDate(GARMIN_HISTORY_START)).toBe("2026-04-16");
    expect(text(syncRange(TODAY, null))).toBe("2026-04-16..2026-11-13");
  });

  it("re-reads the last three synced days", () => {
    expect(RESYNC_OVERLAP_DAYS).toBe(3);
    expect(text(syncRange(TODAY, unsafeCalendarDate(2026, 11, 12)))).toBe(
      "2026-11-09..2026-11-13",
    );
    expect(text(syncRange(TODAY, TODAY))).toBe("2026-11-10..2026-11-13");
  });

  it("never starts before the history or after today", () => {
    expect(text(syncRange(TODAY, unsafeCalendarDate(2026, 4, 17)))).toBe(
      "2026-04-16..2026-11-13",
    );
    expect(text(syncRange(TODAY, unsafeCalendarDate(2026, 12, 31)))).toBe(
      "2026-11-13..2026-11-13",
    );
    const beforeHistory = unsafeCalendarDate(2026, 4, 1);
    expect(text(syncRange(beforeHistory, null))).toBe("2026-04-01..2026-04-01");
  });
});

describe("chunkRange", () => {
  it("splits a range into chunks of at most the given number of days", () => {
    const chunks = chunkRange(syncRange(TODAY, null), 31).map(text);

    expect(chunks).toHaveLength(7);
    expect(chunks[0]).toBe("2026-04-16..2026-05-16");
    expect(chunks[1]).toBe("2026-05-17..2026-06-16");
    expect(chunks.at(-1)).toBe("2026-10-19..2026-11-13");
  });

  it("keeps a short range in one chunk", () => {
    const range = { from: unsafeCalendarDate(2026, 11, 10), to: TODAY };

    expect(chunkRange(range, 365).map(text)).toEqual([
      "2026-11-10..2026-11-13",
    ]);
    expect(chunkRange({ from: TODAY, to: TODAY }, 1).map(text)).toEqual([
      "2026-11-13..2026-11-13",
    ]);
  });

  it("refuses an empty chunk size", () => {
    expect(() => chunkRange({ from: TODAY, to: TODAY }, 0)).toThrow();
  });
});
