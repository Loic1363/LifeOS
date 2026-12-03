import { describe, expect, it } from "vitest";
import { PreviewDatabaseRefusal } from "./preview-database.ts";
import {
  CLOSED_PROXY,
  DEFAULT_API_PORT,
  OUTBOUND_VARIABLES_CLEARED,
  WEB_PORT,
  apiEnvironment,
  previewSettingsFrom,
  webEnvironment,
} from "./preview-environment.ts";

const DEVELOPMENT = {
  DATABASE_URL: "postgresql://lifeos:pw@127.0.0.1:5432/lifeos",
  API_PORT: "4000",
  GARMIN_PERSONAL_API_KEY: "real-key",
  DEEPL_API_KEY: "real-deepl",
  OPEN_LIBRARY_CONTACT: "someone",
  LIFEOS_RELEASES_REPOSITORY: "owner/name",
  FILES_ROOT: "D:\\Drive",
  ACHIEVEMENTS_CATALOG_PATH: "config/achievements.json",
};

describe("the preview settings", () => {
  it("point at lifeos_preview, the API port of .env and port 5173", () => {
    expect(previewSettingsFrom(DEVELOPMENT)).toEqual({
      databaseUrl: "postgresql://lifeos:pw@127.0.0.1:5432/lifeos_preview",
      apiPort: 4000,
      webPort: WEB_PORT,
    });
  });

  it("use the default API port when .env names none", () => {
    expect(
      previewSettingsFrom({ ...DEVELOPMENT, API_PORT: undefined }).apiPort,
    ).toBe(DEFAULT_API_PORT);
  });

  it("refuse an invalid API port, the web port, and a remote database", () => {
    expect(() =>
      previewSettingsFrom({ ...DEVELOPMENT, API_PORT: "http" }),
    ).toThrow("API_PORT");
    expect(() =>
      previewSettingsFrom({ ...DEVELOPMENT, API_PORT: String(WEB_PORT) }),
    ).toThrow("port of the web app");
    expect(() =>
      previewSettingsFrom({
        ...DEVELOPMENT,
        DATABASE_URL: "postgresql://lifeos:pw@pi.local:5432/lifeos",
      }),
    ).toThrow(PreviewDatabaseRefusal);
  });
});

describe("the environment of the preview API", () => {
  const settings = previewSettingsFrom(DEVELOPMENT);
  const environment = apiEnvironment(DEVELOPMENT, settings);

  it("uses lifeos_preview and the API port", () => {
    expect(environment["DATABASE_URL"]).toBe(settings.databaseUrl);
    expect(environment["API_PORT"]).toBe("4000");
  });

  it("clears every setting that leads to an outbound call, as empty values that .env cannot fill again", () => {
    for (const name of OUTBOUND_VARIABLES_CLEARED) {
      expect(environment[name]).toBe("");
    }
    expect(environment["GARMIN_SYNC_INTERVAL_MINUTES"]).toBe("0");
  });

  it("sends any remaining outbound request to a closed local port", () => {
    expect(environment["NODE_USE_ENV_PROXY"]).toBe("1");
    expect(environment["HTTP_PROXY"]).toBe(CLOSED_PROXY);
    expect(environment["HTTPS_PROXY"]).toBe(CLOSED_PROXY);
    expect(environment["NO_PROXY"]).toContain("localhost");
  });

  it("keeps the other settings of .env", () => {
    expect(environment["ACHIEVEMENTS_CATALOG_PATH"]).toBe(
      "config/achievements.json",
    );
  });
});

describe("the environment of the preview web app", () => {
  it("sends the API calls to the preview API port", () => {
    const settings = previewSettingsFrom(DEVELOPMENT);
    expect(webEnvironment(DEVELOPMENT, settings)["API_PORT"]).toBe("4000");
  });
});
