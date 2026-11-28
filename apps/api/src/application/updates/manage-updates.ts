import type { BackupIdentity } from "../../domain/backups/backup-name.js";
import type { ClientDevice } from "../../domain/files/client-device.js";
import {
  type ListedRelease,
  listedReleases,
} from "../../domain/updates/releases.js";
import {
  type UpdaterStatus,
  noticeOf,
} from "../../domain/updates/system-checks.js";
import {
  automaticCandidate,
  dailyBackupTakenToday,
  nextLocalDayStart,
  offeredVersion,
} from "../../domain/updates/update-schedule.js";
import type { Clock } from "../clock.js";
import { MaintenanceGate } from "../fresh-start/maintenance-gate.js";
import type { ReleasesSnapshot, ReleasesWatch } from "./releases-watch.js";
import {
  UPDATER_NOT_CONFIGURED_MESSAGE,
  UPDATER_UNREACHABLE_MESSAGE,
  UpdatesError,
} from "./updates-error.js";
import {
  type OperationDetailRecord,
  type OperationRecord,
  type PasswordCheck,
  type ReleasesSource,
  type ReleasesTokenStore,
  ReleasesUnavailableError,
  type UpdatePlanRecord,
  type UpdatePreferences,
  type UpdatePreferencesStore,
  type UpdaterClient,
  UpdaterRefusedError,
  type UpdaterStateRecord,
  UpdaterUnavailableError,
} from "./updates-ports.js";

export interface UpdatesOverview {
  readonly installedVersion: string;
  readonly updaterStatus: UpdaterStatus;
  readonly releases: readonly ListedRelease[];
  readonly releasesState: {
    readonly status: ReleasesSnapshot["status"];
    readonly detail: string | null;
    readonly checkedAt: Date | null;
  };
  readonly automatic: boolean;
  readonly offer: string | null;
  readonly releasesToken: {
    readonly set: boolean;
    readonly expiresOn: string | null;
  };
  readonly registryTokenExpiresOn: string | null;
  readonly operation: OperationRecord | null;
  readonly lastOperation: OperationRecord | null;
  readonly notice: OperationRecord | null;
}

export interface UpdaterReading {
  readonly status: UpdaterStatus;
  readonly state: UpdaterStateRecord | null;
}

export interface OperationProgress {
  readonly operation: OperationRecord | null;
  readonly lastOperation: OperationRecord | null;
}

export interface UpdatesContext {
  readonly installedVersion: string;
  readonly timeZone: string;
}

export const REFUSED_TOKEN_MESSAGE = "GitHub refused this token";

function refusedAs(error: unknown): never {
  if (error instanceof UpdaterRefusedError) {
    throw new UpdatesError(
      error.code === "busy" ? "update_in_progress" : "update_refused",
      error.message,
    );
  }
  if (error instanceof UpdaterUnavailableError) {
    throw new UpdatesError("updater_unavailable", UPDATER_UNREACHABLE_MESSAGE);
  }
  throw error;
}

async function asked<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    return refusedAs(error);
  }
}

export class ManageUpdates {
  constructor(
    private readonly updater: UpdaterClient,
    private readonly watch: ReleasesWatch,
    private readonly source: ReleasesSource,
    private readonly tokens: ReleasesTokenStore,
    private readonly preferences: UpdatePreferencesStore,
    private readonly passwords: PasswordCheck,
    private readonly clock: Clock,
    private readonly context: UpdatesContext,
    private readonly gate: MaintenanceGate = new MaintenanceGate(),
  ) {}

  async readUpdater(): Promise<UpdaterReading> {
    if (!this.updater.configured) {
      return { status: "not-configured", state: null };
    }
    try {
      return { status: "reachable", state: await this.updater.state() };
    } catch (error) {
      if (error instanceof UpdaterUnavailableError) {
        return { status: "unreachable", state: null };
      }
      throw error;
    }
  }

  private requireUpdater(): void {
    if (!this.updater.configured) {
      throw new UpdatesError(
        "updater_unavailable",
        UPDATER_NOT_CONFIGURED_MESSAGE,
      );
    }
  }

  async overview(): Promise<UpdatesOverview> {
    const [reading, preferences, token] = await Promise.all([
      this.readUpdater(),
      this.preferences.read(),
      this.tokens.read(),
    ]);
    const installed =
      reading.state?.installedVersion ?? this.context.installedVersion;
    const snapshot = this.watch.current();
    const lastOperation = reading.state?.lastOperation ?? null;
    const operation = reading.state?.operation ?? null;
    return {
      installedVersion: installed,
      updaterStatus: reading.status,
      releases: listedReleases(snapshot.releases, installed),
      releasesState: {
        status: snapshot.status,
        detail: snapshot.detail,
        checkedAt: snapshot.checkedAt,
      },
      automatic: preferences.automatic,
      offer:
        reading.status === "reachable"
          ? offeredVersion({
              releases: snapshot.releases,
              installed,
              skippedVersion: preferences.skippedVersion,
              remindAfter:
                preferences.remindAfter === null
                  ? null
                  : new Date(preferences.remindAfter),
              now: this.clock.now(),
              operationRunning: operation !== null,
            })
          : null,
      releasesToken: {
        set: token !== null,
        expiresOn: token?.expiresOn ?? null,
      },
      registryTokenExpiresOn: preferences.registryTokenExpiresOn,
      operation,
      lastOperation,
      notice:
        operation === null
          ? noticeOf(lastOperation, preferences.noticeSeenOperationId)
          : null,
    };
  }

  async check(): Promise<UpdatesOverview> {
    await this.watch.refreshUnlessRecent();
    return this.overview();
  }

  async plan(version: string): Promise<UpdatePlanRecord> {
    this.requireUpdater();
    return asked(() => this.updater.plan(version));
  }

  async install(
    device: ClientDevice,
    version: string,
    password: string,
    acceptedRestore: string | null,
  ): Promise<OperationRecord> {
    this.requireUpdater();
    await this.passwords.confirm(device, password);
    const holder = this.gate.heldBy;
    if (holder !== null) {
      throw new UpdatesError(
        "update_in_progress",
        `LifeOS is busy with ${holder}. Wait for it to end, then install the version.`,
      );
    }
    return asked(() => this.updater.install(version, "user", acceptedRestore));
  }

  async operation(): Promise<OperationProgress> {
    this.requireUpdater();
    const state = await asked(() => this.updater.state());
    return { operation: state.operation, lastOperation: state.lastOperation };
  }

  async history(): Promise<readonly OperationRecord[]> {
    this.requireUpdater();
    return asked(() => this.updater.history());
  }

  async detail(id: string): Promise<OperationDetailRecord | null> {
    this.requireUpdater();
    return asked(() => this.updater.detail(id));
  }

  private async change(change: Partial<UpdatePreferences>): Promise<void> {
    await this.preferences.write({
      ...(await this.preferences.read()),
      ...change,
    });
  }

  async setAutomatic(
    device: ClientDevice,
    automatic: boolean,
    password: string,
  ): Promise<UpdatesOverview> {
    await this.passwords.confirm(device, password);
    await this.change({ automatic });
    return this.overview();
  }

  async setRegistryTokenExpiry(
    device: ClientDevice,
    expiresOn: string | null,
    password: string,
  ): Promise<UpdatesOverview> {
    await this.passwords.confirm(device, password);
    await this.change({ registryTokenExpiresOn: expiresOn });
    return this.overview();
  }

  async setReleasesToken(
    device: ClientDevice,
    token: string,
    password: string,
  ): Promise<UpdatesOverview> {
    await this.passwords.confirm(device, password);
    let expiresOn: string | null = null;
    try {
      expiresOn = (await this.source.read(token)).tokenExpiresOn;
    } catch (error) {
      if (!(error instanceof ReleasesUnavailableError)) {
        throw error;
      }
      if (error.failure === "refused") {
        throw new UpdatesError(
          "releases_unavailable",
          `${REFUSED_TOKEN_MESSAGE}: ${error.message}`,
        );
      }
    }
    await this.tokens.write({ token, expiresOn });
    await this.watch.refresh();
    return this.overview();
  }

  async removeReleasesToken(
    device: ClientDevice,
    password: string,
  ): Promise<UpdatesOverview> {
    await this.passwords.confirm(device, password);
    await this.tokens.remove();
    await this.watch.refresh();
    return this.overview();
  }

  async remindLater(): Promise<UpdatesOverview> {
    await this.change({
      remindAfter: nextLocalDayStart(
        this.clock.now(),
        this.context.timeZone,
      ).toISOString(),
    });
    return this.overview();
  }

  async skip(version: string): Promise<UpdatesOverview> {
    await this.change({ skippedVersion: version });
    return this.overview();
  }

  async noticeSeen(operationId: string): Promise<UpdatesOverview> {
    await this.change({ noticeSeenOperationId: operationId });
    return this.overview();
  }

  async runAutomaticUpdate(
    backups: readonly BackupIdentity[],
  ): Promise<string> {
    const preferences = await this.preferences.read();
    if (!preferences.automatic) {
      return "Automatic updates are off.";
    }
    if (!this.updater.configured) {
      return "There is no updater.";
    }
    if (this.gate.heldBy !== null) {
      return `LifeOS is busy with ${this.gate.heldBy}.`;
    }
    const now = this.clock.now();
    if (!dailyBackupTakenToday(backups, now, this.context.timeZone)) {
      return "No daily backup was taken today, so nothing is installed tonight.";
    }
    const snapshot = await this.watch.refresh();
    if (snapshot.status !== "readable") {
      return `The releases cannot be read (${snapshot.status}).`;
    }
    try {
      const state = await this.updater.state();
      if (state.operation !== null) {
        return "An operation is already running.";
      }
      const candidate = automaticCandidate({
        releases: snapshot.releases,
        installed: state.installedVersion,
        skippedVersion: preferences.skippedVersion,
        operations: await this.updater.history(),
      });
      if (candidate === null) {
        return `No new full release above ${state.installedVersion}.`;
      }
      const started = await this.updater.install(candidate, "automatic", null);
      return `Installing ${started.toVersion} automatically (operation ${started.id}).`;
    } catch (error) {
      if (
        error instanceof UpdaterRefusedError ||
        error instanceof UpdaterUnavailableError
      ) {
        return `The automatic update did not start: ${error.message}`;
      }
      throw error;
    }
  }
}
