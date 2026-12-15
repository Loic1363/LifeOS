import { describe, expect, it } from "vitest";
import { OutsideRequest, ownRequest } from "./own-requests";

const LIFEOS = "http://lifeos.test";

describe("ownRequest", () => {
  it("lets the map ask LifeOS", () => {
    for (const address of [
      "http://lifeos.test/api/road/map/tiles/1/0/0",
      "/api/road/map/tiles/1/0/0",
    ]) {
      expect(ownRequest(address, LIFEOS)).toEqual({ url: address });
    }
  });

  it.each([
    "https://tiles.example.test/1/0/0",
    "https://lifeos.test/api/road/map",
    "http://lifeos.test:8080/api/road/map",
    "//tiles.example.test/1/0/0",
  ])("refuses %s", (address) => {
    expect(() => ownRequest(address, LIFEOS)).toThrow(OutsideRequest);
  });
});
