import { describe, expect, it } from "vitest";
import {
  distanceMeters,
  isCoordinates,
  roundedCoordinate,
} from "./coordinates.js";

describe("coordinates", () => {
  it("are rounded to five decimals", () => {
    expect(roundedCoordinate(-43.5851234)).toBe(-43.58512);
    expect(roundedCoordinate(172.570036)).toBe(172.57004);
  });

  it("are refused outside the globe", () => {
    expect(isCoordinates(-43.5, 172.6)).toBe(true);
    expect(isCoordinates(-91, 172.6)).toBe(false);
    expect(isCoordinates(-43.5, 181)).toBe(false);
    expect(isCoordinates(Number.NaN, 0)).toBe(false);
  });

  it("are about 111 km apart for one degree of latitude", () => {
    expect(
      distanceMeters(
        { latitude: -43, longitude: 172.6 },
        { latitude: -44, longitude: 172.6 },
      ),
    ).toBeCloseTo(111_195, -1);
  });
});
