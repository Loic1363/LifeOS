import type { GarminStatusResponse } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import {
  canSyncNow,
  connectionText,
  keyExpiryText,
  syncIntervalText,
} from "./garmin-settings-view";
import { englishWording } from "../../style";

const STATUS: GarminStatusResponse = {
  configured: true,
  keyExpiresOn: null,
  keyDaysLeft: null,
  state: "idle",
  running: null,
  lastSync: null,
  lastSuccessAt: null,
  syncIntervalMinutes: 180,
};

const FAILED_SYNC: NonNullable<GarminStatusResponse["lastSync"]> = {
  id: 7,
  trigger: "scheduled",
  startedAt: "2026-11-18T08:00:00.000Z",
  finishedAt: "2026-11-18T08:00:02.000Z",
  from: "2026-11-15",
  to: "2026-11-18",
  outcome: "failed",
  errorCode: "key_rejected",
  requests: 1,
  counts: {
    dailySummaries: { created: 0, updated: 0 },
    sleep: { created: 0, updated: 0 },
    activities: { created: 0, updated: 0 },
  },
};

describe("connectionText", () => {
  it("says whether a key is set, missing or rejected", () => {
    expect(connectionText(undefined, englishWording)).toBe("Checking…");
    expect(
      connectionText({ ...STATUS, configured: false }, englishWording),
    ).toBe("Not set up: no Garmin key on the server");
    expect(connectionText(STATUS, englishWording)).toBe(
      "Key set on the server",
    );
    expect(
      connectionText({ ...STATUS, lastSync: FAILED_SYNC }, englishWording),
    ).toBe("Key rejected by Garmin");
    expect(
      connectionText(
        {
          ...STATUS,
          lastSync: { ...FAILED_SYNC, errorCode: "rate_limited" },
        },
        englishWording,
      ),
    ).toBe("Key set on the server");
  });
});

describe("keyExpiryText", () => {
  it("gives the expiry date of the key when the server knows it", () => {
    expect(keyExpiryText(undefined, englishWording)).toBeNull();
    expect(keyExpiryText(STATUS, englishWording)).toBeNull();
    expect(
      keyExpiryText(
        { ...STATUS, keyExpiresOn: "2027-01-12", keyDaysLeft: 55 },
        englishWording,
      ),
    ).toBe("Expires on 12 Jan 2027");
    expect(
      keyExpiryText(
        {
          ...STATUS,
          keyExpiresOn: "2026-11-01",
          keyDaysLeft: -17,
        },
        englishWording,
      ),
    ).toBe("Expired on 1 Nov 2026");
  });
});

describe("syncIntervalText", () => {
  it.each([
    [0, "Off"],
    [1, "Every minute"],
    [45, "Every 45 minutes"],
    [60, "Every hour"],
    [180, "Every 3 hours"],
    [90, "Every 1 h 30 min"],
    [10080, "Every 168 hours"],
  ])("reads %i minutes as %s", (minutes, text) => {
    expect(syncIntervalText(minutes, englishWording)).toBe(text);
  });
});

describe("canSyncNow", () => {
  it("needs a key and no sync in progress", () => {
    expect(canSyncNow(undefined)).toBe(false);
    expect(canSyncNow({ ...STATUS, configured: false })).toBe(false);
    expect(canSyncNow({ ...STATUS, state: "running" })).toBe(false);
    expect(canSyncNow(STATUS)).toBe(true);
  });
});
