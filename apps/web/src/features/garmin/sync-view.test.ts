import type { GarminStatusResponse } from "@lifeos/contracts";
import { describe, expect, it } from "vitest";
import { garminSync, UNCONFIGURED_STATUS } from "../../../test/fake-garmin-api";
import { keyExpiryNotice, syncView, type SyncViewSources } from "./sync-view";
import { englishWording } from "../../style";

const NOW = new Date("2026-11-13T10:12:00Z");

const CONFIGURED: GarminStatusResponse = {
  ...UNCONFIGURED_STATUS,
  configured: true,
};

function viewOf(overrides: Partial<SyncViewSources>) {
  return syncView(
    {
      status: CONFIGURED,
      statusFailed: false,
      starting: false,
      startFailed: false,
      now: NOW,
      ...overrides,
    },
    englishWording,
  );
}

describe("syncView", () => {
  it("tells how long ago the last successful sync ended", () => {
    expect(
      viewOf({
        status: {
          ...CONFIGURED,
          lastSync: garminSync(3),
          lastSuccessAt: "2026-11-13T10:00:00.000Z",
        },
      }),
    ).toEqual({ state: "idle", status: "Synced 12 min ago" });
  });

  it("spins while a sync runs or starts", () => {
    expect(
      viewOf({
        status: {
          ...CONFIGURED,
          state: "running",
          running: garminSync(4, { outcome: "running" }),
        },
      }),
    ).toEqual({ state: "running", status: "Syncing…" });
    expect(viewOf({ starting: true })).toEqual({
      state: "running",
      status: "Syncing…",
    });
  });

  it.each([
    ["key_rejected", "Sync failed: Garmin key rejected"],
    ["not_configured", "Sync failed: No Garmin key on the server"],
    ["garmin_unavailable", "Sync failed: Garmin unavailable"],
    ["rate_limited", "Sync failed: Garmin asked to wait"],
    ["unexpected_response", "Sync failed: Unexpected answer from Garmin"],
    ["interrupted", "Sync failed: Sync interrupted"],
  ] as const)("names the %s error in a short message", (code, message) => {
    expect(
      viewOf({
        status: {
          ...CONFIGURED,
          lastSync: garminSync(5, { outcome: "failed", errorCode: code }),
          lastSuccessAt: "2026-11-12T10:00:00.000Z",
        },
      }),
    ).toEqual({ state: "error", status: message });
  });

  it("reports a refused start and an unavailable status as errors", () => {
    expect(viewOf({ startFailed: true })).toEqual({
      state: "error",
      status: "Couldn't start the sync",
    });
    expect(viewOf({ status: undefined, statusFailed: true })).toEqual({
      state: "error",
      status: "Garmin status unavailable",
    });
  });

  it("says when nothing was synced yet, and when no key is set", () => {
    expect(viewOf({})).toEqual({ state: "idle", status: "Never synced" });
    expect(viewOf({ status: UNCONFIGURED_STATUS })).toEqual({
      state: "idle",
      status: "Garmin not set up",
    });
    expect(viewOf({ status: undefined })).toEqual({
      state: "idle",
      status: "Checking Garmin…",
    });
  });
});

describe("keyExpiryNotice", () => {
  const expiring = (keyDaysLeft: number | null): GarminStatusResponse => ({
    ...CONFIGURED,
    keyExpiresOn: "2027-11-20",
    keyDaysLeft,
  });

  it("warns from 14 days before the key expires", () => {
    expect(keyExpiryNotice(expiring(14), englishWording)).toBe(
      "Your Garmin key expires on 20 Nov 2027. Create a new one in Garmin Connect and update the server.",
    );
    expect(keyExpiryNotice(expiring(0), englishWording)).not.toBeNull();
    expect(keyExpiryNotice(expiring(15), englishWording)).toBeNull();
  });

  it("says the key expired once the date has passed", () => {
    expect(keyExpiryNotice(expiring(-2), englishWording)).toBe(
      "Your Garmin key expired on 20 Nov 2027. Create a new one in Garmin Connect and update the server.",
    );
  });

  it("stays silent while the expiry date is unknown", () => {
    expect(keyExpiryNotice(CONFIGURED, englishWording)).toBeNull();
    expect(keyExpiryNotice(undefined, englishWording)).toBeNull();
  });
});
