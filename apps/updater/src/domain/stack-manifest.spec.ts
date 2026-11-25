import { describe, expect, it } from "vitest";
import {
  MANIFEST_OF_VERSIONS_WITHOUT_ONE,
  servicesMissingFrom,
  versionFileText,
  versionOfVersionFile,
} from "./stack-manifest.ts";

describe("the stack manifest", () => {
  it("does not ask for the tools service, which Compose leaves out of its configuration behind its profile", () => {
    const defined = new Set([
      "postgres",
      "migrate",
      "api",
      "proxy",
      "backup",
      "updater",
    ]);
    expect(
      servicesMissingFrom(MANIFEST_OF_VERSIONS_WITHOUT_ONE, defined),
    ).toEqual([]);
  });

  it("names the services a definition lacks", () => {
    const defined = new Set(["postgres", "migrate", "api", "backup"]);
    expect(
      servicesMissingFrom(MANIFEST_OF_VERSIONS_WITHOUT_ONE, defined),
    ).toEqual(["updater", "proxy", "proxy"]);
  });

  it("writes and reads the installed version", () => {
    expect(versionOfVersionFile(versionFileText("0.2.1"))).toBe("0.2.1");
    expect(versionOfVersionFile("LIFEOS_VERSION=\n")).toBeNull();
  });
});
