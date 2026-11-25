import type { PublishedRelease } from "../../domain/updates/releases.js";
import type { ReleasesStatus } from "../../domain/updates/system-checks.js";
import type { Clock } from "../clock.js";
import {
  type ReleasesSource,
  type ReleasesTokenStore,
  ReleasesUnavailableError,
} from "./updates-ports.js";

export const ON_DEMAND_INTERVAL_MS = 60_000;

export interface ReleasesSnapshot {
  readonly releases: readonly PublishedRelease[];
  readonly status: ReleasesStatus;
  readonly detail: string | null;
  readonly checkedAt: Date | null;
}

export const NO_TOKEN_DETAIL =
  "No releases token is set. Enter one below to see the published versions.";
export const NOT_CONFIGURED_DETAIL =
  "This build does not know its repository, so it cannot read releases.";

export class ReleasesWatch {
  private snapshot: ReleasesSnapshot;
  private inFlight: Promise<ReleasesSnapshot> | null = null;

  constructor(
    private readonly source: ReleasesSource,
    private readonly tokens: ReleasesTokenStore,
    private readonly clock: Clock,
  ) {
    this.snapshot = {
      releases: [],
      status: source.configured ? "no-token" : "not-configured",
      detail: source.configured ? NO_TOKEN_DETAIL : NOT_CONFIGURED_DETAIL,
      checkedAt: null,
    };
  }

  current(): ReleasesSnapshot {
    return this.snapshot;
  }

  refresh(): Promise<ReleasesSnapshot> {
    this.inFlight ??= this.read().finally(() => {
      this.inFlight = null;
    });
    return this.inFlight;
  }

  async refreshUnlessRecent(): Promise<ReleasesSnapshot> {
    const checkedAt = this.snapshot.checkedAt;
    if (
      checkedAt !== null &&
      this.clock.now().getTime() - checkedAt.getTime() < ON_DEMAND_INTERVAL_MS
    ) {
      return this.snapshot;
    }
    return this.refresh();
  }

  private async read(): Promise<ReleasesSnapshot> {
    const now = this.clock.now();
    if (!this.source.configured) {
      this.snapshot = { ...this.snapshot, checkedAt: now };
      return this.snapshot;
    }
    const stored = await this.tokens.read();
    if (stored === null) {
      this.snapshot = {
        releases: [],
        status: "no-token",
        detail: NO_TOKEN_DETAIL,
        checkedAt: now,
      };
      return this.snapshot;
    }
    try {
      const reading = await this.source.read(stored.token);
      if (
        reading.tokenExpiresOn !== stored.expiresOn &&
        reading.tokenExpiresOn !== null
      ) {
        await this.tokens.write({
          ...stored,
          expiresOn: reading.tokenExpiresOn,
        });
      }
      this.snapshot = {
        releases: reading.releases,
        status: "readable",
        detail: null,
        checkedAt: now,
      };
    } catch (error) {
      if (!(error instanceof ReleasesUnavailableError)) {
        throw error;
      }
      this.snapshot = {
        releases: error.failure === "refused" ? [] : this.snapshot.releases,
        status: error.failure,
        detail: error.message,
        checkedAt: now,
      };
    }
    return this.snapshot;
  }
}
