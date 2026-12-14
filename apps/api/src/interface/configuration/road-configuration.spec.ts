import { describe, expect, it } from "vitest";
import {
  DAWARICH_API_KEY_MAX_LENGTH,
  loadRoadConfiguration,
  missingDawarichSettings,
} from "./road-configuration.js";

const KEY = "5c1d0e7f9a2b4c68d3e1f0a9b8c7d6e5";

function refusalOf(environment: Record<string, string>): string {
  try {
    loadRoadConfiguration(environment);
    return "";
  } catch (error) {
    return error instanceof Error ? error.message : "";
  }
}

describe("loadRoadConfiguration", () => {
  it("reads Dawarich with no settings when the variables are missing or empty", () => {
    const empty = {
      source: "dawarich",
      dawarichUrl: null,
      dawarichApiKey: null,
    };

    expect(loadRoadConfiguration({})).toEqual(empty);
    expect(
      loadRoadConfiguration({
        DAWARICH_URL: " ",
        DAWARICH_API_KEY: "",
        ROAD_DATA_SOURCE: "",
      }),
    ).toEqual(empty);
    expect(missingDawarichSettings(loadRoadConfiguration({}))).toEqual([
      "DAWARICH_URL",
      "DAWARICH_API_KEY",
    ]);
  });

  it("reads the address without its trailing slashes, and the key", () => {
    const configuration = loadRoadConfiguration({
      DAWARICH_URL: " http://192.0.2.10:3000/ ",
      DAWARICH_API_KEY: ` ${KEY} `,
    });

    expect(configuration).toEqual({
      source: "dawarich",
      dawarichUrl: "http://192.0.2.10:3000",
      dawarichApiKey: KEY,
    });
    expect(missingDawarichSettings(configuration)).toEqual([]);
    expect(
      loadRoadConfiguration({
        DAWARICH_URL: "https://pi.example.test/dawarich//",
      }).dawarichUrl,
    ).toBe("https://pi.example.test/dawarich");
  });

  it.each([
    "dawarich.test:3000",
    "ftp://dawarich.test",
    "http://user:secret-word@dawarich.test:3000",
    "http://dawarich.test:3000/?api_key=secret-word",
    "http://dawarich.test:3000/#secret-word",
  ])("refuses the address %s without printing it", (address) => {
    const message = refusalOf({ DAWARICH_URL: address });

    expect(message).toContain("DAWARICH_URL");
    expect(message).not.toContain("secret-word");
    expect(message).not.toContain("dawarich.test");
  });

  it("refuses a key that could not travel in a header, without printing it", () => {
    for (const key of [
      "two words",
      "first\nsecond",
      "x".repeat(DAWARICH_API_KEY_MAX_LENGTH + 1),
    ]) {
      const message = refusalOf({ DAWARICH_API_KEY: key });

      expect(message).toContain("DAWARICH_API_KEY");
      expect(message).not.toContain("two words");
      expect(message).not.toContain("second");
      expect(message).not.toContain("xxxx");
    }
  });

  it("takes the demo source outside production only", () => {
    expect(
      loadRoadConfiguration({
        ROAD_DATA_SOURCE: "demo",
        NODE_ENV: "development",
      }).source,
    ).toBe("demo");
    expect(
      refusalOf({ ROAD_DATA_SOURCE: "demo", NODE_ENV: "production" }),
    ).toContain("refused in production");
    expect(refusalOf({ ROAD_DATA_SOURCE: "gpx" })).toContain(
      "ROAD_DATA_SOURCE must be dawarich or demo",
    );
  });
});
