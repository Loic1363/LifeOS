import {
  ROAD_COORDINATE_DECIMALS,
  ROAD_SOURCES,
  ROAD_TRACK_POINTS_MAX,
  ROAD_UNAVAILABLE_REASONS,
  ROAD_WEEK_DAYS,
} from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  ROAD_FAILURES,
  ROAD_SOURCE_NAMES,
} from "../application/road/road-source.js";
import { DAYS_PER_WEEK } from "../domain/calendar/iso-week.js";
import { COORDINATE_DECIMALS } from "../domain/road/coordinates.js";
import { TRACK_POINTS_MAX } from "../domain/road/track-simplification.js";

describe("the road contract and the API", () => {
  it("agree on the bound of a track and the precision of a coordinate", () => {
    expect(ROAD_TRACK_POINTS_MAX).toBe(TRACK_POINTS_MAX);
    expect(ROAD_COORDINATE_DECIMALS).toBe(COORDINATE_DECIMALS);
    expect(ROAD_WEEK_DAYS).toBe(DAYS_PER_WEEK);
  });

  it("agree on the sources and the reasons of an unavailable source", () => {
    expect(ROAD_SOURCES).toEqual(ROAD_SOURCE_NAMES);
    expect(ROAD_UNAVAILABLE_REASONS).toEqual(ROAD_FAILURES);
  });
});
