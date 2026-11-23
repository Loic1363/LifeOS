import { describe, expect, it } from "vitest";
import { loadBuildConfiguration } from "./build-configuration.js";

const PACKAGE_VERSION = (): string => "0.3.1";

describe("loadBuildConfiguration", () => {
  it("reads the version, the release date and the commit of an image", () => {
    expect(
      loadBuildConfiguration(
        {
          LIFEOS_VERSION: "0.2.0-rc.1",
          LIFEOS_RELEASE_DATE: "2026-11-24",
          LIFEOS_COMMIT: " 0123456789ABCDEF0123456789abcdef01234567 ",
        },
        PACKAGE_VERSION,
      ),
    ).toEqual({
      version: "0.2.0-rc.1",
      releaseDate: "2026-11-24",
      commit: "0123456789abcdef0123456789abcdef01234567",
    });
  });

  it("falls back on the version of package.json, without date or commit, in development", () => {
    expect(loadBuildConfiguration({}, PACKAGE_VERSION)).toEqual({
      version: "0.3.1",
      releaseDate: null,
      commit: null,
    });
  });

  it("reads the version of the repository's package.json by default", () => {
    expect(loadBuildConfiguration({}).version).toMatch(/^\d+\.\d+\.\d+/);
  });

  it.each([
    [{ LIFEOS_VERSION: "v0.1.0" }, "LIFEOS_VERSION must be a semantic version"],
    [{ LIFEOS_VERSION: "0.1" }, "LIFEOS_VERSION must be a semantic version"],
    [
      { LIFEOS_RELEASE_DATE: "2026-02-30" },
      "LIFEOS_RELEASE_DATE must be a date",
    ],
    [{ LIFEOS_COMMIT: "main" }, "LIFEOS_COMMIT must be a commit hash"],
  ])("stops the start-up on %j", (environment, message) => {
    expect(() => loadBuildConfiguration(environment, PACKAGE_VERSION)).toThrow(
      message,
    );
  });
});
