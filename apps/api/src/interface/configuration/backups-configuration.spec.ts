import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { loadBackupsConfiguration } from "./backups-configuration.js";

const ROOT = resolve("/srv/lifeos");

describe("loadBackupsConfiguration", () => {
  it("reads the backups from the backups folder of the repository by default", () => {
    expect(loadBackupsConfiguration({}, ROOT, "Europe/Brussels")).toEqual({
      folder: join(ROOT, "backups"),
      timeZone: "Europe/Brussels",
    });
  });

  it("takes BACKUPS_PATH, relative to the repository or absolute", () => {
    const elsewhere = resolve("/data/backups");
    expect(
      loadBackupsConfiguration({ BACKUPS_PATH: elsewhere }, ROOT, "UTC").folder,
    ).toBe(elsewhere);
    expect(
      loadBackupsConfiguration({ BACKUPS_PATH: " saved " }, ROOT, "UTC").folder,
    ).toBe(join(ROOT, "saved"));
  });

  it("takes the time zone of the server by default", () => {
    expect(loadBackupsConfiguration({}, ROOT).timeZone).toBe(
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    );
  });
});
