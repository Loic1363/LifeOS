import { describe, expect, it } from "vitest";
import {
  formatBytes,
  formatDriveSpace,
  formatFileDate,
  formatItemCount,
  formatRetryDelay,
  formatSearchDuration,
  formatSelectedCount,
  formatTransferProgress,
} from "./files";

const GB = 1024 ** 3;

describe("formatBytes", () => {
  it.each([
    [0, "0 B"],
    [512, "512 B"],
    [1024, "1 KB"],
    [1536, "1.5 KB"],
    [24 * 1024 ** 2, "24 MB"],
    [1.1 * GB, "1.1 GB"],
    [407 * GB, "407 GB"],
    [2.5 * 1024 ** 4, "2.5 TB"],
    [5000 * 1024 ** 4, "5000 TB"],
    [-4, "0 B"],
  ])("writes %d bytes as %s", (bytes, text) => {
    expect(formatBytes(bytes)).toBe(text);
  });
});

describe("the texts of the Files page", () => {
  it("writes the free space of the drive", () => {
    expect(formatDriveSpace(407 * GB, 468 * GB)).toBe("407 GB free of 468 GB");
  });

  it("writes the date and the time of a change", () => {
    expect(formatFileDate(new Date(2026, 10, 19, 18, 2))).toBe(
      "19 Nov 2026, 18:02",
    );
  });

  it("counts items and the selection", () => {
    expect(formatItemCount(1)).toBe("1 item");
    expect(formatItemCount(0)).toBe("0 items");
    expect(formatItemCount(12)).toBe("12 items");
    expect(formatSelectedCount(3)).toBe("3 selected");
  });

  it("writes how far an upload is", () => {
    expect(formatTransferProgress(120 * 1024 ** 2, 1.1 * GB)).toBe(
      "120 MB of 1.1 GB",
    );
  });

  it("writes a wait in seconds, then in minutes rounded up", () => {
    expect(formatRetryDelay(0)).toBe("1 s");
    expect(formatRetryDelay(30)).toBe("30 s");
    expect(formatRetryDelay(60)).toBe("1 min");
    expect(formatRetryDelay(61)).toBe("2 min");
    expect(formatRetryDelay(900)).toBe("15 min");
  });

  it("writes how long a search took", () => {
    expect(formatSearchDuration(1240)).toBe("1.2 s");
    expect(formatSearchDuration(5000)).toBe("5.0 s");
  });
});
