import { describe, expect, it } from "vitest";
import { isVideoLengthText, parseVideoLength } from "./video-length";

describe("a typed video duration", () => {
  it.each([
    ["12:34", 754],
    ["0:45", 45],
    ["1:02:45", 3765],
    ["59:59", 3599],
    ["90:00", 5400],
    ["24:00:00", 86_400],
    [" 3:07 ", 187],
  ])("reads %s as YouTube shows it, %d seconds", (text, seconds) => {
    expect(parseVideoLength(text)).toBe(seconds);
  });

  it("reads a plain number as minutes", () => {
    expect(parseVideoLength("25")).toBe(1500);
    expect(parseVideoLength("1")).toBe(60);
  });

  it.each([
    "",
    "0",
    "0:00",
    "12:60",
    "1:60:00",
    "1:2:3",
    "12:3",
    "abc",
    "24:00:01",
    "1441",
  ])("has no duration for %j", (text) => {
    expect(parseVideoLength(text)).toBeNull();
  });

  it("lets only digits and colons be typed, eight characters at most", () => {
    expect(isVideoLengthText("")).toBe(true);
    expect(isVideoLengthText("1:02:45")).toBe(true);
    expect(isVideoLengthText("12:")).toBe(true);
    expect(isVideoLengthText("12m")).toBe(false);
    expect(isVideoLengthText("123:45:67")).toBe(false);
  });
});
