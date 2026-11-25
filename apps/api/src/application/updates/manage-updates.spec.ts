import { describe, expect, it } from "vitest";
import {
  FakeReleasesSource,
  FakeUpdaterClient,
  MemoryPreferences,
  MemoryTokenStore,
  RELEASES_TOKEN,
  operation,
  release,
} from "../../../test/fake-updates.js";
import { backupNameOf } from "../../domain/backups/backup-name.js";
import { ManageUpdates } from "./manage-updates.js";
import { ON_DEMAND_INTERVAL_MS, ReleasesWatch } from "./releases-watch.js";

class Clock {
  instant = new Date("2026-11-26T03:00:00Z").getTime();

  now(): Date {
    return new Date(this.instant);
  }
}

function setup() {
  const clock = new Clock();
  const updater = new FakeUpdaterClient();
  const source = new FakeReleasesSource();
  const tokens = new MemoryTokenStore();
  const preferences = new MemoryPreferences();
  source.releases = [
    release("0.2.0"),
    release("0.2.1"),
    release("0.2.2"),
    release("0.3.0-rc.1"),
  ];
  tokens.stored = { token: RELEASES_TOKEN, expiresOn: null };
  const watch = new ReleasesWatch(source, tokens, clock);
  const manage = new ManageUpdates(
    updater,
    watch,
    source,
    tokens,
    preferences,
    { confirm: () => Promise.resolve() },
    clock,
    { installedVersion: "0.2.0", timeZone: "Europe/Brussels" },
  );
  return { clock, updater, source, tokens, preferences, watch, manage };
}

const DAILY_TODAY = {
  name: backupNameOf("daily", new Date("2026-11-26T02:30:00Z")),
  kind: "daily" as const,
  createdAt: new Date("2026-11-26T02:30:00Z"),
};

describe("ReleasesWatch", () => {
  it("records the expiry GitHub gives for the token", async () => {
    const { watch, tokens } = setup();
    expect((await watch.refresh()).status).toBe("readable");
    expect(tokens.stored?.expiresOn).toBe("2027-11-25");
  });

  it("reads again on demand only after a minute", async () => {
    const { watch, source, clock } = setup();
    await watch.refresh();
    await watch.refreshUnlessRecent();
    expect(source.tokensSeen).toHaveLength(1);
    clock.instant += ON_DEMAND_INTERVAL_MS;
    await watch.refreshUnlessRecent();
    expect(source.tokensSeen).toHaveLength(2);
  });

  it("keeps the releases it knew when GitHub cannot be reached, and says so", async () => {
    const { watch, source } = setup();
    await watch.refresh();
    source.unreachable();
    const snapshot = await watch.refresh();
    expect(snapshot.status).toBe("unreachable");
    expect(snapshot.releases).toHaveLength(4);
  });
});

describe("the automatic update at night", () => {
  it("does nothing while the option is off, the default", async () => {
    const { manage, updater } = setup();
    expect(await manage.runAutomaticUpdate([DAILY_TODAY])).toBe(
      "Automatic updates are off.",
    );
    expect(updater.installs).toEqual([]);
  });

  it("installs the newest full release once the daily backup of the day exists", async () => {
    const { manage, updater, preferences } = setup();
    preferences.stored = { ...preferences.stored, automatic: true };
    expect(await manage.runAutomaticUpdate([])).toBe(
      "No daily backup was taken today, so nothing is installed tonight.",
    );
    expect(await manage.runAutomaticUpdate([DAILY_TODAY])).toBe(
      "Installing 0.2.2 automatically (operation 20261125T143000Z-0a1b).",
    );
    expect(updater.installs).toEqual([
      { version: "0.2.2", trigger: "automatic", acceptedRestore: null },
    ]);
  });

  it("does not try again a version that failed", async () => {
    const { manage, updater, preferences } = setup();
    preferences.stored = { ...preferences.stored, automatic: true };
    updater.operations.unshift(
      operation({ toVersion: "0.2.2", state: "rolled-back" }),
    );
    await manage.runAutomaticUpdate([DAILY_TODAY]);
    expect(updater.installs.map((install) => install.version)).toEqual([
      "0.2.1",
    ]);
  });

  it("waits for an operation in progress", async () => {
    const { manage, updater, preferences } = setup();
    preferences.stored = { ...preferences.stored, automatic: true };
    updater.running = operation({ state: "running", finishedAt: null });
    expect(await manage.runAutomaticUpdate([DAILY_TODAY])).toBe(
      "An operation is already running.",
    );
  });
});
