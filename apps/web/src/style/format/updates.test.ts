import { describe, expect, it } from "vitest";
import { formatDaysLeft, formatElapsed } from "./updates";

describe("formatElapsed", () => {
  it.each([
    [0, "0 s"],
    [12_400, "12 s"],
    [65_000, "1 min 05 s"],
    [3_725_000, "1 h 02 min"],
    [-5, "0 s"],
  ])("writes %d ms as %s", (milliseconds, text) => {
    expect(formatElapsed(milliseconds)).toBe(text);
  });
});

describe("formatDaysLeft", () => {
  it.each([
    [30, "expires in 30 days"],
    [1, "expires tomorrow"],
    [0, "expires today"],
    [-1, "expired yesterday"],
    [-4, "expired 4 days ago"],
  ])("writes %d days as %s", (days, text) => {
    expect(formatDaysLeft(days)).toBe(text);
  });
});
