import { describe, expect, it } from "vitest";
import { type RoadPosition, trackLines } from "./track-lines.js";

function at(
  time: string,
  latitude: number,
  longitude: number,
  trackId: number | null = 1,
): RoadPosition {
  return {
    at: new Date(`2026-12-14T${time}Z`),
    latitude,
    longitude,
    trackId,
    city: null,
    country: null,
  };
}

describe("the lines of a day's track", () => {
  it("draws one line per track, in time order, rounded to five decimals", () => {
    const lines = trackLines([
      at("06:41:00", -43.5545678, 172.6012344),
      at("06:40:00", -43.5851234, 172.5703456),
      at("06:42:00", -43.5531234, 172.6834567),
    ]);

    expect(lines).toEqual([
      [
        { latitude: -43.58512, longitude: 172.57035 },
        { latitude: -43.55457, longitude: 172.60123 },
        { latitude: -43.55312, longitude: 172.68346 },
      ],
    ]);
  });

  it("starts a new line when the track changes or after a gap of more than ten minutes", () => {
    const lines = trackLines([
      at("06:40:00", -43.58, 172.57, 1),
      at("06:41:00", -43.57, 172.58, 1),
      at("07:00:00", -43.56, 172.59, 2),
      at("07:01:00", -43.55, 172.6, 2),
      at("07:20:00", -43.54, 172.61, 2),
      at("07:21:00", -43.53, 172.62, 2),
    ]);

    expect(lines.map((line) => line.length)).toEqual([2, 2, 2]);
  });

  it("keeps points not yet in a track on the line they continue", () => {
    const lines = trackLines([
      at("06:40:00", -43.58, 172.57, 4),
      at("06:41:00", -43.57, 172.58, 4),
      at("06:41:30", -43.56, 172.59, null),
    ]);

    expect(lines).toHaveLength(1);
    expect(lines[0]).toHaveLength(3);
  });

  it("drops repeated points and lines that keep a single point", () => {
    const lines = trackLines([
      at("06:40:00", -43.580001, 172.57),
      at("06:40:10", -43.580002, 172.57),
      at("09:00:00", -43.5, 172.6),
    ]);

    expect(lines).toEqual([]);
  });
});
