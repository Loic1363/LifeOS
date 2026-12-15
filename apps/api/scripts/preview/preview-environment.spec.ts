import { readFile, stat } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { PreviewDatabaseRefusal } from "./preview-database.ts";
import {
  CLOSED_PROXY,
  DEFAULT_API_PORT,
  HOSTS_NOT_PROXIED,
  LOCAL_ADDRESSES,
  OUTBOUND_VARIABLES_CLEARED,
  PREVIEW_ROAD_DATA_SOURCE,
  PREVIEW_ROAD_MAP_FILE,
  ROAD_DATA_SOURCE_VARIABLE,
  ROAD_MAP_FILE_VARIABLE,
  WEB_PORT,
  YOUTUBE_API_KEY_VARIABLE,
  YOUTUBE_HOSTS_LET_THROUGH,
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

  it("reads road data from the demo source, never from the Dawarich of .env", () => {
    const withDawarich = apiEnvironment(
      {
        ...DEVELOPMENT,
        DAWARICH_URL: "http://192.0.2.10:3000",
        DAWARICH_API_KEY: "real-dawarich",
        ROAD_DATA_SOURCE: "dawarich",
      },
      settings,
    );

    expect(withDawarich["DAWARICH_URL"]).toBe("");
    expect(withDawarich["DAWARICH_API_KEY"]).toBe("");
    expect(withDawarich[ROAD_DATA_SOURCE_VARIABLE]).toBe(
      PREVIEW_ROAD_DATA_SOURCE,
    );
    expect(PREVIEW_ROAD_DATA_SOURCE).toBe("demo");
  });

  it("draws the road map from the fictional file of the preview, never from the map of .env", () => {
    const withMap = apiEnvironment(
      { ...DEVELOPMENT, ROAD_MAP_FILE: "D:\\Maps\\region.pmtiles" },
      settings,
    );

    expect(withMap[ROAD_MAP_FILE_VARIABLE]).toBe(PREVIEW_ROAD_MAP_FILE);
  });

  it("finds that file in the repository, small, with its credit beside it", async () => {
    const root = new URL("../../../../", import.meta.url);
    const file = new URL(PREVIEW_ROAD_MAP_FILE, root);

    expect((await stat(file)).size).toBeLessThanOrEqual(5_000_000);
    expect(await readFile(new URL("README.md", file), "utf8")).toContain(
      "© OpenStreetMap contributors",
    );
  });

  it("sends any remaining outbound request to a closed local port", () => {
    expect(environment["NODE_USE_ENV_PROXY"]).toBe("1");
    expect(environment["HTTP_PROXY"]).toBe(CLOSED_PROXY);
    expect(environment["HTTPS_PROXY"]).toBe(CLOSED_PROXY);
    expect(environment["NO_PROXY"]).toContain("localhost");
  });

  it("lets the two hosts of YouTube metadata through, by their exact names and no other host", () => {
    expect(YOUTUBE_HOSTS_LET_THROUGH).toEqual([
      "www.googleapis.com",
      "www.youtube.com",
    ]);
    expect(environment["NO_PROXY"]).toBe(HOSTS_NOT_PROXIED);
    expect(environment["NO_PROXY"]?.split(",")).toEqual([
      ...LOCAL_ADDRESSES.split(","),
      "www.googleapis.com",
      "www.youtube.com",
    ]);
    for (const host of environment["NO_PROXY"]?.split(",") ?? []) {
      expect(host).not.toMatch(/^[.*]/);
    }
  });

  it("keeps the YouTube key of .env when there is one, and sets none otherwise", () => {
    expect(OUTBOUND_VARIABLES_CLEARED).not.toContain(YOUTUBE_API_KEY_VARIABLE);
    expect(
      apiEnvironment(
        { ...DEVELOPMENT, [YOUTUBE_API_KEY_VARIABLE]: "real-youtube" },
        settings,
      )[YOUTUBE_API_KEY_VARIABLE],
    ).toBe("real-youtube");
    expect(YOUTUBE_API_KEY_VARIABLE in environment).toBe(false);
  });

  it("still clears every other outbound setting when a YouTube key is set", () => {
    const withKey = apiEnvironment(
      { ...DEVELOPMENT, [YOUTUBE_API_KEY_VARIABLE]: "real-youtube" },
      settings,
    );

    for (const name of OUTBOUND_VARIABLES_CLEARED) {
      expect(withKey[name]).toBe("");
    }
    expect(OUTBOUND_VARIABLES_CLEARED).toEqual([
      "GARMIN_PERSONAL_API_KEY",
      "GARMIN_PERSONAL_API_KEY_EXPIRES",
      "GARMIN_API_BASE_URL",
      "DEEPL_API_KEY",
      "MYMEMORY_CONTACT",
      "OPEN_LIBRARY_CONTACT",
      "LIFEOS_RELEASES_REPOSITORY",
      "LIFEOS_RELEASES_API_URL",
      "UPDATER_URL",
      "UPDATER_SECRET_FILE",
      "FILES_ROOT",
      "DAWARICH_URL",
      "DAWARICH_API_KEY",
    ]);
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
