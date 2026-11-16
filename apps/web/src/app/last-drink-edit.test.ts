import { describe, expect, it } from "vitest";
import { lastDrinkEditDay, lastDrinkEditState } from "./last-drink-edit";

describe("the request to edit the last drink", () => {
  it("carries the log day of the drink from one page to Today", () => {
    expect(lastDrinkEditDay(lastDrinkEditState("2026-11-09"))).toBe(
      "2026-11-09",
    );
  });

  it("is absent from any other navigation state", () => {
    expect(lastDrinkEditDay(null)).toBeNull();
    expect(lastDrinkEditDay(undefined)).toBeNull();
    expect(lastDrinkEditDay("2026-11-09")).toBeNull();
    expect(lastDrinkEditDay({})).toBeNull();
    expect(lastDrinkEditDay({ editLastDrinkOn: "yesterday" })).toBeNull();
    expect(lastDrinkEditDay({ editLastDrinkOn: 20261109 })).toBeNull();
  });
});
