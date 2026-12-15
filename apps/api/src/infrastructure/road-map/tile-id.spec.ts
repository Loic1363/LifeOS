import { describe, expect, it } from "vitest";
import { tileIdOf } from "./tile-id.js";

describe("tileIdOf", () => {
  it.each([
    [0, 0, 0, 0],
    [1, 0, 0, 1],
    [1, 0, 1, 2],
    [1, 1, 1, 3],
    [1, 1, 0, 4],
    [2, 0, 0, 5],
    [12, 3423, 1763, 19_078_479],
  ])("follows the published example %i/%i/%i", (z, x, y, id) => {
    expect(tileIdOf({ z, x, y })).toBe(id);
  });

  it("gives every tile of a zoom its own number, one after the other", () => {
    const side = 8;
    const ids = Array.from({ length: side * side }, (_, index) =>
      tileIdOf({ z: 3, x: index % side, y: Math.floor(index / side) }),
    ).sort((left, right) => left - right);

    expect(ids).toEqual(ids.map((_, index) => 21 + index));
  });
});
