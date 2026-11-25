import { describe, expect, it } from "vitest";
import {
  compareVersionTexts,
  hasUpdater,
  isPrereleaseVersion,
  parseSemanticVersion,
  semanticVersionSchema,
} from "./semantic-version.js";

describe("parseSemanticVersion", () => {
  it("reads a version with its pre-release identifiers", () => {
    expect(parseSemanticVersion("0.2.0-check.1")).toEqual({
      major: 0,
      minor: 2,
      patch: 0,
      prerelease: ["check", "1"],
    });
  });

  it.each(["v0.2.0", "0.2", "01.2.0", "0.2.0-", "0.2.0+build", "latest", ""])(
    "refuses %j",
    (text) => {
      expect(parseSemanticVersion(text)).toBeNull();
      expect(semanticVersionSchema.safeParse(text).success).toBe(false);
    },
  );

  it("refuses a text longer than 64 characters", () => {
    expect(parseSemanticVersion(`0.2.0-${"a".repeat(60)}`)).toBeNull();
  });
});

describe("compareVersionTexts", () => {
  it.each([
    ["0.2.0", "0.1.0", 1],
    ["0.1.0", "0.2.0", -1],
    ["1.0.0", "0.9.9", 1],
    ["0.2.0", "0.2.0", 0],
    ["0.2.0", "0.2.0-rc.1", 1],
    ["0.2.0-rc.2", "0.2.0-rc.1", 1],
    ["0.2.0-rc.10", "0.2.0-rc.9", 1],
    ["0.2.0-check.1", "0.2.0-1", 1],
    ["0.2.0-rc.1", "0.2.0-rc.1.1", -1],
  ])("orders %s against %s as %d", (left, right, expected) => {
    expect(compareVersionTexts(left, right)).toBe(expected);
  });

  it("throws on a text that is not a version", () => {
    expect(() => compareVersionTexts("0.2", "0.2.0")).toThrow(
      "not a semantic version",
    );
  });
});

describe("isPrereleaseVersion", () => {
  it("tells a pre-release from a full release", () => {
    expect(isPrereleaseVersion("0.2.0-rc.1")).toBe(true);
    expect(isPrereleaseVersion("0.2.0")).toBe(false);
  });
});

describe("hasUpdater", () => {
  it.each([
    ["0.1.0", false],
    ["0.1.9", false],
    ["0.2.0-check.1", true],
    ["0.2.0", true],
    ["1.0.0", true],
  ])("%s has an updater: %s", (version, expected) => {
    expect(hasUpdater(version)).toBe(expected);
  });
});
