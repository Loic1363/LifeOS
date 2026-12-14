import type { RoadCall } from "../src/application/road/cached-road-source.js";
import {
  type RoadFailure,
  type RoadRead,
  type RoadSource,
  type RoadSourceName,
  readFailure,
  readValue,
} from "../src/application/road/road-source.js";
import type { Drive } from "../src/domain/road/drives.js";
import {
  type InstantRange,
  contains,
  overlapMilliseconds,
} from "../src/domain/road/road-periods.js";
import type { RoadVisit } from "../src/domain/road/road-stops.js";
import type { RoadYearStats } from "../src/domain/road/road-year.js";
import type { RoadPosition } from "../src/domain/road/track-lines.js";

export interface ScriptedFailure {
  readonly failure: RoadFailure;
  readonly detail: string;
}

export interface ScriptedRoadData {
  readonly drives?: readonly Drive[];
  readonly positions?: readonly RoadPosition[];
  readonly visits?: readonly RoadVisit[];
  readonly stats?: readonly RoadYearStats[];
}

function overlaps(drive: Drive, range: InstantRange): boolean {
  return (
    overlapMilliseconds({ start: drive.startedAt, end: drive.endedAt }, range) >
      0 || contains(range, drive.startedAt)
  );
}

export class ScriptedRoadSource implements RoadSource {
  readonly calls: RoadCall[] = [];
  readonly failures = new Map<RoadCall, ScriptedFailure>();

  constructor(
    private readonly data: ScriptedRoadData = {},
    readonly name: RoadSourceName = "dawarich",
  ) {}

  failOn(call: RoadCall, failure: RoadFailure, detail = "answered 500"): this {
    this.failures.set(call, { failure, detail });
    return this;
  }

  drives(range: InstantRange): Promise<RoadRead<readonly Drive[]>> {
    return this.answer("tracks", () =>
      (this.data.drives ?? []).filter((drive) => overlaps(drive, range)),
    );
  }

  positions(range: InstantRange): Promise<RoadRead<readonly RoadPosition[]>> {
    return this.answer("points", () =>
      (this.data.positions ?? []).filter((position) =>
        contains(range, position.at),
      ),
    );
  }

  visits(range: InstantRange): Promise<RoadRead<readonly RoadVisit[]>> {
    return this.answer("visits", () =>
      (this.data.visits ?? []).filter((visit) =>
        contains(range, visit.arrivedAt),
      ),
    );
  }

  yearStats(): Promise<RoadRead<readonly RoadYearStats[]>> {
    return this.answer("stats", () => this.data.stats ?? []);
  }

  private answer<T>(call: RoadCall, value: () => T): Promise<RoadRead<T>> {
    this.calls.push(call);
    const failure = this.failures.get(call);
    return Promise.resolve(
      failure === undefined
        ? readValue(value())
        : readFailure(failure.failure, failure.detail),
    );
  }
}
