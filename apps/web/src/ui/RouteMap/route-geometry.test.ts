import { describe, expect, it } from "vitest";
import { boundsOf, longitudeLatitude } from "./route-geometry";

describe("boundsOf", () => {
  it("holds every point", () => {
    expect(
      boundsOf([
        { latitude: -43.58, longitude: 172.57 },
        { latitude: -43.3, longitude: 172.59 },
        { latitude: -43.55, longitude: 172.68 },
      ]),
    ).toEqual({ west: 172.57, south: -43.58, east: 172.68, north: -43.3 });
  });

  it("is a point for one point, and nothing without any", () => {
    expect(boundsOf([{ latitude: -43.5, longitude: 172.5 }])).toEqual({
      west: 172.5,
      south: -43.5,
      east: 172.5,
      north: -43.5,
    });
    expect(boundsOf([])).toBeNull();
  });
});

describe("longitudeLatitude", () => {
  it("puts the longitude first, as the map wants it", () => {
    expect(longitudeLatitude({ latitude: -43.5, longitude: 172.5 })).toEqual([
      172.5, -43.5,
    ]);
  });
});
