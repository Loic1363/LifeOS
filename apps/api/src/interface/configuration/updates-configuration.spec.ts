import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { loadUpdatesConfiguration } from "./updates-configuration.js";

const ROOT = resolve("/srv/lifeos");

describe("loadUpdatesConfiguration", () => {
  it("runs without an updater or a repository by default", () => {
    expect(loadUpdatesConfiguration({}, ROOT)).toEqual({
      updaterUrl: null,
      secretFile: null,
      folder: resolve(ROOT, ".cache/updates"),
      repository: null,
      releasesApiUrl: "https://api.github.com",
      backupMinute: 210,
    });
  });

  it("reads the production settings", () => {
    expect(
      loadUpdatesConfiguration(
        {
          UPDATER_URL: "http://updater:8080/",
          UPDATER_SECRET_FILE: "/updater-secret/secret",
          UPDATES_PATH: "/updates",
          LIFEOS_RELEASES_REPOSITORY: "owner/LifeOS",
          BACKUP_TIME: "04:15",
        },
        ROOT,
      ),
    ).toMatchObject({
      updaterUrl: "http://updater:8080",
      secretFile: "/updater-secret/secret",
      folder: resolve("/updates"),
      repository: "owner/LifeOS",
      backupMinute: 255,
    });
  });

  it.each([
    [
      { UPDATER_URL: "updater:8080" },
      "UPDATER_URL must be an http or https address",
    ],
    [
      { LIFEOS_RELEASES_API_URL: "file:///etc" },
      "LIFEOS_RELEASES_API_URL must be an http or https address",
    ],
    [
      { LIFEOS_RELEASES_REPOSITORY: "owner" },
      "must name a repository as owner/name",
    ],
    [{ BACKUP_TIME: "25:00" }, "BACKUP_TIME must be a 24-hour time"],
  ])("refuses %j", (environment, message) => {
    expect(() => loadUpdatesConfiguration(environment, ROOT)).toThrow(message);
  });
});
