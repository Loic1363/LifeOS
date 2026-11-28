import {
  isBackupStale,
  latestBackup,
} from "../../domain/backups/backup-freshness.js";
import {
  type CheckState,
  MINIMUM_FREE_BYTES_FOR_UPDATE,
  type ReleasesStatus,
  type UpdaterStatus,
  backupCheck,
  dataDiskCheck,
  operationCheck,
  registryTokenCheck,
  registryTokenRefused,
  releasesCheck,
  servicesCheck,
  shareDiskCheck,
  tokenCheck,
  updaterCheck,
} from "../../domain/updates/system-checks.js";
import { daysUntil } from "../../domain/updates/update-schedule.js";
import type { BackupCatalog, StoredBackup } from "../about/about-ports.js";
import type { Clock } from "../clock.js";
import type { ResetWithUndo } from "../fresh-start/get-fresh-start.js";
import type { DatabaseProbe } from "../health/database-probe.js";
import type { ManageUpdates } from "./manage-updates.js";
import type { ReleasesWatch } from "./releases-watch.js";
import type {
  DiskProbe,
  DiskSpaceRecord,
  OperationRecord,
  ReleasesTokenStore,
  ServiceRecord,
  UpdatePreferencesStore,
} from "./updates-ports.js";

export interface SystemStatusFolders {
  readonly dataDisk: string;
  readonly share: string | null;
}

interface TokenReport {
  readonly state: CheckState;
  readonly expiresOn: string | null;
  readonly daysLeft: number | null;
}

export interface SystemStatusReport {
  readonly checkedAt: Date;
  readonly services: {
    readonly state: CheckState;
    readonly items: readonly ServiceRecord[];
  };
  readonly database: { readonly state: CheckState; readonly up: boolean };
  readonly backup: {
    readonly state: CheckState;
    readonly last: StoredBackup | null;
    readonly stale: boolean;
  };
  readonly operation: {
    readonly state: CheckState;
    readonly last: OperationRecord | null;
  };
  readonly dataDisk: {
    readonly state: CheckState;
    readonly space: DiskSpaceRecord | null;
    readonly updatesRefused: boolean;
  };
  readonly shareDisk: {
    readonly state: CheckState;
    readonly configured: boolean;
    readonly space: DiskSpaceRecord | null;
  };
  readonly updater: {
    readonly state: CheckState;
    readonly status: UpdaterStatus;
  };
  readonly releases: {
    readonly state: CheckState;
    readonly status: ReleasesStatus;
    readonly detail: string | null;
    readonly checkedAt: Date | null;
  };
  readonly releasesToken: TokenReport & { readonly set: boolean };
  readonly registryToken: TokenReport & { readonly refused: boolean };
  readonly freshStart: {
    readonly state: CheckState;
    readonly last: ResetWithUndo | null;
  };
}

export interface LastResetReader {
  lastReset(): Promise<ResetWithUndo | null>;
}

export const NO_RESET_READER: LastResetReader = {
  lastReset: () => Promise.resolve(null),
};

export class GetSystemStatus {
  constructor(
    private readonly updates: ManageUpdates,
    private readonly watch: ReleasesWatch,
    private readonly tokens: ReleasesTokenStore,
    private readonly preferences: UpdatePreferencesStore,
    private readonly database: DatabaseProbe,
    private readonly backups: BackupCatalog,
    private readonly disk: DiskProbe,
    private readonly folders: SystemStatusFolders,
    private readonly clock: Clock,
    private readonly timeZone: string,
    private readonly freshStart: LastResetReader = NO_RESET_READER,
  ) {}

  private tokenReport(expiresOn: string | null, now: Date): TokenReport {
    const daysLeft =
      expiresOn === null ? null : daysUntil(expiresOn, now, this.timeZone);
    return { state: tokenCheck(daysLeft), expiresOn, daysLeft };
  }

  async execute(): Promise<SystemStatusReport> {
    const now = this.clock.now();
    const [
      reading,
      databaseUp,
      backups,
      dataSpace,
      shareSpace,
      token,
      preferences,
      lastReset,
    ] = await Promise.all([
      this.updates.readUpdater(),
      this.database.isReachable().catch(() => false),
      this.backups.list().catch(() => []),
      this.disk.space(this.folders.dataDisk),
      this.folders.share === null
        ? Promise.resolve(null)
        : this.disk.space(this.folders.share),
      this.tokens.read(),
      this.preferences.read(),
      this.freshStart.lastReset().catch(() => null),
    ]);
    const last = latestBackup(backups);
    const stale = isBackupStale(last, now);
    const lastOperation = reading.state?.lastOperation ?? null;
    const services = reading.state?.services ?? [];
    const snapshot = this.watch.current();
    const releasesToken = this.tokenReport(token?.expiresOn ?? null, now);
    const registryToken = this.tokenReport(
      preferences.registryTokenExpiresOn,
      now,
    );
    const refused = registryTokenRefused(lastOperation);
    return {
      checkedAt: now,
      services: {
        state: servicesCheck(services, reading.status),
        items: services,
      },
      database: { state: databaseUp ? "ok" : "problem", up: databaseUp },
      backup: { state: backupCheck(last !== null, stale), last, stale },
      operation: { state: operationCheck(lastOperation), last: lastOperation },
      dataDisk: {
        state: dataDiskCheck(dataSpace?.freeBytes ?? null),
        space: dataSpace,
        updatesRefused:
          dataSpace !== null &&
          dataSpace.freeBytes < MINIMUM_FREE_BYTES_FOR_UPDATE,
      },
      shareDisk: {
        state: shareDiskCheck(
          this.folders.share !== null,
          shareSpace?.freeBytes ?? null,
        ),
        configured: this.folders.share !== null,
        space: shareSpace,
      },
      updater: { state: updaterCheck(reading.status), status: reading.status },
      releases: {
        state: releasesCheck(snapshot.status),
        status: snapshot.status,
        detail: snapshot.detail,
        checkedAt: snapshot.checkedAt,
      },
      releasesToken: {
        ...releasesToken,
        state: token === null ? "unknown" : releasesToken.state,
        set: token !== null,
      },
      registryToken: {
        ...registryToken,
        state: registryTokenCheck(refused, registryToken.daysLeft),
        refused,
      },
      freshStart: { state: "ok", last: lastReset },
    };
  }
}
