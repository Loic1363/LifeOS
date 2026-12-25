import { describe, expect, it } from "vitest";
import { lastDrinkEditDay } from "./last-drink-edit";
import { asksToLogOuting, logOutingState } from "./log-outing";

describe("the request to log an outing", () => {
  it("travels from the Social page to Today", () => {
    expect(asksToLogOuting(logOutingState())).toBe(true);
  });

  it("is absent from any other navigation state", () => {
    expect(asksToLogOuting(null)).toBe(false);
    expect(asksToLogOuting(undefined)).toBe(false);
    expect(asksToLogOuting("logOuting")).toBe(false);
    expect(asksToLogOuting({})).toBe(false);
    expect(asksToLogOuting({ logOuting: "yes" })).toBe(false);
    expect(asksToLogOuting({ editLastDrinkOn: "2026-11-09" })).toBe(false);
  });

  it("is never read as a request to edit the last drink", () => {
    expect(lastDrinkEditDay(logOutingState())).toBeNull();
  });
});
