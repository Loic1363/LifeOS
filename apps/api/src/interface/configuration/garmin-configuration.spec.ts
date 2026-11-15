import { describe, expect, it } from "vitest";
import { unsafeCalendarDate } from "../../domain/calendar/calendar-date.js";
import {
  DEFAULT_GARMIN_BASE_URL,
  DEFAULT_GARMIN_SYNC_INTERVAL_MINUTES,
  loadGarminConfiguration,
} from "./garmin-configuration.js";

describe("loadGarminConfiguration", () => {
  it("has no key, no expiry and the default interval and server when nothing is set", () => {
    expect(loadGarminConfiguration({})).toEqual({
      apiKey: null,
      keyExpiresOn: null,
      syncIntervalMinutes: DEFAULT_GARMIN_SYNC_INTERVAL_MINUTES,
      baseUrl: DEFAULT_GARMIN_BASE_URL,
    });
    expect(DEFAULT_GARMIN_SYNC_INTERVAL_MINUTES).toBe(180);
  });

  it("reads the key, its expiry, the interval and the server", () => {
    expect(
      loadGarminConfiguration({
        GARMIN_PERSONAL_API_KEY: " invented-key ",
        GARMIN_PERSONAL_API_KEY_EXPIRES: "2027-11-20",
        GARMIN_SYNC_INTERVAL_MINUTES: "0",
        GARMIN_API_BASE_URL: "http://127.0.0.1:9/",
      }),
    ).toEqual({
      apiKey: "invented-key",
      keyExpiresOn: unsafeCalendarDate(2027, 11, 20),
      syncIntervalMinutes: 0,
      baseUrl: "http://127.0.0.1:9",
    });
  });

  it("treats a blank key as missing", () => {
    expect(
      loadGarminConfiguration({ GARMIN_PERSONAL_API_KEY: "  " }).apiKey,
    ).toBeNull();
  });

  it("refuses an expiry that is not a calendar date", () => {
    expect(() =>
      loadGarminConfiguration({
        GARMIN_PERSONAL_API_KEY_EXPIRES: "20/11/2027",
      }),
    ).toThrow(
      "GARMIN_PERSONAL_API_KEY_EXPIRES must be a calendar date in YYYY-MM-DD format",
    );
  });

  it.each(["-1", "1.5", "every hour", "10081"])(
    "refuses the interval %s",
    (interval) => {
      expect(() =>
        loadGarminConfiguration({ GARMIN_SYNC_INTERVAL_MINUTES: interval }),
      ).toThrow(
        "GARMIN_SYNC_INTERVAL_MINUTES must be an integer between 0 and 10080",
      );
    },
  );

  it("refuses a server that is not an http(s) URL", () => {
    expect(() =>
      loadGarminConfiguration({ GARMIN_API_BASE_URL: "ftp://garmin.invalid" }),
    ).toThrow("GARMIN_API_BASE_URL must be an http(s) URL");
  });

  it("never mentions the key in an error", () => {
    let message = "";
    try {
      loadGarminConfiguration({
        GARMIN_PERSONAL_API_KEY: "secret-invented-key",
        GARMIN_SYNC_INTERVAL_MINUTES: "x",
      });
    } catch (error) {
      message = error instanceof Error ? error.message : "";
    }
    expect(message).not.toBe("");
    expect(message).not.toContain("secret-invented-key");
  });
});
