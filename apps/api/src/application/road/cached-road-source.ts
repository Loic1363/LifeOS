import type { Drive } from "../../domain/road/drives.js";
import type { InstantRange } from "../../domain/road/road-periods.js";
import type { RoadVisit } from "../../domain/road/road-stops.js";
import type { RoadYearStats } from "../../domain/road/road-year.js";
import type { RoadPosition } from "../../domain/road/track-lines.js";
import type { Clock } from "../clock.js";
import type {
  RoadLog,
  RoadRead,
  RoadSource,
  RoadSourceName,
} from "./road-source.js";

export interface RoadCacheRules {
  readonly closedRangeMilliseconds: number;
  readonly openRangeMilliseconds: number;
  readonly statsMilliseconds: number;
  readonly failureMilliseconds: number;
  readonly maximumEntries: number;
}

const MINUTE = 60_000;

export const ROAD_CACHE_RULES: RoadCacheRules = {
  closedRangeMilliseconds: 6 * 60 * MINUTE,
  openRangeMilliseconds: MINUTE,
  statsMilliseconds: 5 * MINUTE,
  failureMilliseconds: MINUTE / 2,
  maximumEntries: 300,
};

export type RoadCall = "tracks" | "points" | "visits" | "stats";

export const ROAD_SOURCE_LABELS: Readonly<Record<RoadSourceName, string>> = {
  dawarich: "Dawarich",
  demo: "Demo road source",
};

interface Entry {
  readonly read: RoadRead<unknown>;
  readonly expiresAt: number;
}

function keyOf(call: RoadCall, range: InstantRange | null): string {
  return range === null
    ? call
    : `${call}:${range.start.toISOString()}:${range.end.toISOString()}`;
}

export class CachedRoadSource implements RoadSource {
  readonly name: RoadSourceName;
  private readonly entries = new Map<string, Entry>();
  private readonly pending = new Map<string, Promise<RoadRead<unknown>>>();

  constructor(
    private readonly source: RoadSource,
    private readonly clock: Clock,
    private readonly log: RoadLog,
    private readonly rules: RoadCacheRules = ROAD_CACHE_RULES,
  ) {
    this.name = source.name;
  }

  drives(range: InstantRange): Promise<RoadRead<readonly Drive[]>> {
    return this.remembered("tracks", range, () => this.source.drives(range));
  }

  positions(range: InstantRange): Promise<RoadRead<readonly RoadPosition[]>> {
    return this.remembered("points", range, () => this.source.positions(range));
  }

  visits(range: InstantRange): Promise<RoadRead<readonly RoadVisit[]>> {
    return this.remembered("visits", range, () => this.source.visits(range));
  }

  yearStats(): Promise<RoadRead<readonly RoadYearStats[]>> {
    return this.remembered("stats", null, () => this.source.yearStats());
  }

  get size(): number {
    return this.entries.size;
  }

  private remembered<T>(
    call: RoadCall,
    range: InstantRange | null,
    ask: () => Promise<RoadRead<T>>,
  ): Promise<RoadRead<T>> {
    const key = keyOf(call, range);
    const kept = this.entries.get(key);
    if (kept !== undefined && kept.expiresAt > this.clock.now().getTime()) {
      return Promise.resolve(kept.read as RoadRead<T>);
    }
    this.entries.delete(key);
    const waiting = this.pending.get(key);
    if (waiting !== undefined) {
      return waiting as Promise<RoadRead<T>>;
    }
    const asked = ask()
      .then((read) => {
        this.keep(key, call, range, read);
        return read;
      })
      .finally(() => {
        this.pending.delete(key);
      });
    this.pending.set(key, asked);
    return asked;
  }

  private keep(
    key: string,
    call: RoadCall,
    range: InstantRange | null,
    read: RoadRead<unknown>,
  ): void {
    const now = this.clock.now().getTime();
    if (read.kind === "failed") {
      this.log.warn(`${ROAD_SOURCE_LABELS[this.name]} ${call}: ${read.detail}`);
    }
    this.entries.set(key, {
      read,
      expiresAt: now + this.lifetimeOf(read, range, now),
    });
    while (this.entries.size > this.rules.maximumEntries) {
      const oldest = this.entries.keys().next();
      if (oldest.done === true) {
        break;
      }
      this.entries.delete(oldest.value);
    }
  }

  private lifetimeOf(
    read: RoadRead<unknown>,
    range: InstantRange | null,
    now: number,
  ): number {
    if (read.kind === "failed") {
      return this.rules.failureMilliseconds;
    }
    if (range === null) {
      return this.rules.statsMilliseconds;
    }
    return range.end.getTime() <= now
      ? this.rules.closedRangeMilliseconds
      : this.rules.openRangeMilliseconds;
  }
}
