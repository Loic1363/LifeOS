import { describe, expect, it } from "vitest";
import { FixedClock } from "../../../test/fixed-clock.js";
import { ScriptedRoadSource } from "../../../test/scripted-road-source.js";
import type { Drive } from "../../domain/road/drives.js";
import type { InstantRange } from "../../domain/road/road-periods.js";
import { CachedRoadSource, ROAD_CACHE_RULES } from "./cached-road-source.js";
import type { RoadRead } from "./road-source.js";

const NOON = new Date("2026-12-14T12:00:00Z");
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

const YESTERDAY: InstantRange = {
  start: new Date("2026-12-12T23:00:00Z"),
  end: new Date("2026-12-13T23:00:00Z"),
};
const TODAY: InstantRange = {
  start: new Date("2026-12-13T23:00:00Z"),
  end: new Date("2026-12-14T23:00:00Z"),
};

class SlowRoadSource extends ScriptedRoadSource {
  release: (read: RoadRead<readonly Drive[]>) => void = () => undefined;

  override drives(): Promise<RoadRead<readonly Drive[]>> {
    this.calls.push("tracks");
    return new Promise((resolve) => {
      this.release = resolve;
    });
  }
}

function later(milliseconds: number): Date {
  return new Date(NOON.getTime() + milliseconds);
}

function setUp(source = new ScriptedRoadSource()) {
  const clock = new FixedClock(NOON);
  const warnings: string[] = [];
  const cached = new CachedRoadSource(source, clock, {
    warn: (message) => warnings.push(message),
  });
  return { source, clock, warnings, cached };
}

describe("the road cache", () => {
  it("asks once for the same range, and again for another range", async () => {
    const { source, cached } = setUp();

    await cached.drives(TODAY);
    await cached.drives(TODAY);
    await cached.drives(YESTERDAY);

    expect(source.calls).toEqual(["tracks", "tracks"]);
  });

  it("keeps a range that includes now for one minute", async () => {
    const { source, clock, cached } = setUp();

    await cached.positions(TODAY);
    clock.moveTo(later(MINUTE - SECOND));
    await cached.positions(TODAY);
    clock.moveTo(later(MINUTE));
    await cached.positions(TODAY);

    expect(source.calls).toEqual(["points", "points"]);
  });

  it("keeps a range that ended for six hours", async () => {
    const { source, clock, cached } = setUp();

    await cached.visits(YESTERDAY);
    clock.moveTo(later(6 * HOUR - SECOND));
    await cached.visits(YESTERDAY);
    clock.moveTo(later(6 * HOUR));
    await cached.visits(YESTERDAY);

    expect(source.calls).toEqual(["visits", "visits"]);
  });

  it("keeps the statistics for five minutes", async () => {
    const { source, clock, cached } = setUp();

    await cached.yearStats();
    clock.moveTo(later(5 * MINUTE - SECOND));
    await cached.yearStats();
    clock.moveTo(later(5 * MINUTE));
    await cached.yearStats();

    expect(source.calls).toEqual(["stats", "stats"]);
  });

  it("keeps a failure for thirty seconds and warns once per call that failed", async () => {
    const { source, clock, warnings, cached } = setUp(
      new ScriptedRoadSource().failOn("tracks", "key_refused", "answered 401"),
    );

    expect(await cached.drives(YESTERDAY)).toEqual({
      kind: "failed",
      failure: "key_refused",
      detail: "answered 401",
    });
    clock.moveTo(later(29 * SECOND));
    await cached.drives(YESTERDAY);
    clock.moveTo(later(30 * SECOND));
    await cached.drives(YESTERDAY);

    expect(source.calls).toEqual(["tracks", "tracks"]);
    expect(warnings).toEqual([
      "Dawarich tracks: answered 401",
      "Dawarich tracks: answered 401",
    ]);
  });

  it("shares one call between identical requests in flight", async () => {
    const slow = new SlowRoadSource();
    const { cached } = setUp(slow);

    const first = cached.drives(TODAY);
    const second = cached.drives(TODAY);
    slow.release({ kind: "read", value: [] });

    expect(await first).toEqual(await second);
    expect(slow.calls).toEqual(["tracks"]);
  });

  it("forgets the oldest answers beyond its size", async () => {
    const { cached } = setUp();

    for (let day = 0; day < ROAD_CACHE_RULES.maximumEntries + 5; day += 1) {
      const start = new Date(YESTERDAY.start.getTime() - day * 24 * HOUR);
      await cached.drives({ start, end: new Date(start.getTime() + HOUR) });
    }

    expect(cached.size).toBe(ROAD_CACHE_RULES.maximumEntries);
  });

  it("names the source it reads", () => {
    expect(setUp(new ScriptedRoadSource({}, "demo")).cached.name).toBe("demo");
  });
});
