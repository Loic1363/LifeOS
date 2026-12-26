import { describe, expect, it } from "vitest";
import { periodAt, periodOf } from "./greeting-period";

describe("periodAt", () => {
  it("starts each period on its hour and ends it the minute before the next", () => {
    expect(periodAt(4)).toBe("night");
    expect(periodAt(5)).toBe("morning");
    expect(periodAt(11)).toBe("morning");
    expect(periodAt(12)).toBe("afternoon");
    expect(periodAt(17)).toBe("afternoon");
    expect(periodAt(18)).toBe("evening");
    expect(periodAt(21)).toBe("evening");
    expect(periodAt(22)).toBe("night");
    expect(periodAt(23)).toBe("night");
    expect(periodAt(0)).toBe("night");
  });
});

describe("periodOf", () => {
  it("reads the hour on the clock of Brussels, at the minute edges", () => {
    expect(periodOf(new Date("2026-12-26T03:59:00Z"))).toBe("night");
    expect(periodOf(new Date("2026-12-26T04:00:00Z"))).toBe("morning");
    expect(periodOf(new Date("2026-12-26T10:59:00Z"))).toBe("morning");
    expect(periodOf(new Date("2026-12-26T11:00:00Z"))).toBe("afternoon");
    expect(periodOf(new Date("2026-12-26T16:59:00Z"))).toBe("afternoon");
    expect(periodOf(new Date("2026-12-26T17:00:00Z"))).toBe("evening");
    expect(periodOf(new Date("2026-12-26T20:59:00Z"))).toBe("evening");
    expect(periodOf(new Date("2026-12-26T21:00:00Z"))).toBe("night");
    expect(periodOf(new Date("2026-07-01T03:00:00Z"))).toBe("morning");
  });
});
