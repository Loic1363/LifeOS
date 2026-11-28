import { readBackupName } from "../../src/domain/backups/backup-name.ts";
import {
  activityStartUtc,
  sleepEndUtc,
  sleepStartUtc,
} from "../../src/infrastructure/garmin/garmin-mapping.ts";
import {
  type JsonObject,
  asObject,
} from "../../src/infrastructure/garmin/json-reader.ts";
import { quotedIdentifier, quotedLiteral } from "./database-names.ts";

export const SHIFTED_TIME_ZONE = "Europe/Brussels";

const UTC_TIME_ZONES: ReadonlySet<string> = new Set([
  "utc",
  "etc/utc",
  "gmt",
  "etc/gmt",
  "uct",
  "etc/uct",
  "zulu",
  "etc/zulu",
  "universal",
  "etc/universal",
]);

const HOUR_MS = 60 * 60 * 1000;
const EXPLAINED_DIFFERENCES_MS: ReadonlySet<number> = new Set([
  HOUR_MS,
  2 * HOUR_MS,
]);

export class InstantsDoubt extends Error {
  constructor(reason: string) {
    super(
      `The instants of this database were not corrected, and nothing was changed: ${reason}`,
    );
    this.name = "InstantsDoubt";
  }
}

export type SessionZoneKind = "utc" | "shifted" | "unknown";

export function sessionZoneKind(zone: string): SessionZoneKind {
  const name = zone.trim().toLowerCase();
  if (UTC_TIME_ZONES.has(name)) {
    return "utc";
  }
  return name === SHIFTED_TIME_ZONE.toLowerCase() ? "shifted" : "unknown";
}

export function asReadExpression(column: string): string {
  return `(${quotedIdentifier(column)} AT TIME ZONE ${quotedLiteral(SHIFTED_TIME_ZONE)}) AT TIME ZONE 'UTC'`;
}

export function asReadStatement(
  table: string,
  columns: readonly string[],
): string {
  const names = columns.map(quotedIdentifier);
  const assignments = columns
    .map(
      (column) => `${quotedIdentifier(column)} = ${asReadExpression(column)}`,
    )
    .join(", ");
  const held = names.map((name) => `${name} IS NOT NULL`);
  const flags = names.map((name) => `(${name} IS NOT NULL) AS ${name}`);
  const counts = names.map(
    (name) => `count(*) FILTER (WHERE ${name}) AS ${name}`,
  );
  return [
    `WITH changed AS (UPDATE ${quotedIdentifier(table)} SET ${assignments}`,
    `WHERE ${held.join(" OR ")} RETURNING ${flags.join(", ")})`,
    `SELECT ${counts.join(", ")} FROM changed`,
  ].join(" ");
}

export function lockStatement(tables: readonly string[]): string {
  return `LOCK TABLE ${[...tables].sort().map(quotedIdentifier).join(", ")} IN EXCLUSIVE MODE`;
}

export type PayloadKeyType = "date" | "bigint";

export interface PayloadColumn {
  readonly table: string;
  readonly column: string;
  readonly key: string;
  readonly keyType: PayloadKeyType;
  readonly instantOf: (payload: JsonObject) => Date | null;
}

export const PAYLOAD_COLUMNS: readonly PayloadColumn[] = [
  {
    table: "garmin_activity",
    column: "start_utc",
    key: "activity_id",
    keyType: "bigint",
    instantOf: activityStartUtc,
  },
  {
    table: "garmin_sleep",
    column: "start_utc",
    key: "date",
    keyType: "date",
    instantOf: sleepStartUtc,
  },
  {
    table: "garmin_sleep",
    column: "end_utc",
    key: "date",
    keyType: "date",
    instantOf: sleepEndUtc,
  },
];

export type PayloadVerdict = "exact" | "shifted" | "unexplained";

export function payloadVerdict(stored: Date, rebuilt: Date): PayloadVerdict {
  const difference = rebuilt.getTime() - stored.getTime();
  if (difference === 0) {
    return "exact";
  }
  return EXPLAINED_DIFFERENCES_MS.has(difference) ? "shifted" : "unexplained";
}

export interface StoredPayloadValue {
  readonly key: string;
  readonly stored: Date;
  readonly payload: unknown;
}

export interface RebuiltValue {
  readonly key: string;
  readonly stored: Date;
  readonly rebuilt: Date;
}

export interface PayloadPlan {
  readonly column: PayloadColumn;
  readonly changes: readonly RebuiltValue[];
  readonly alreadyExact: number;
  readonly withoutPayload: readonly string[];
  readonly unexplained: readonly RebuiltValue[];
}

export function payloadPlan(
  column: PayloadColumn,
  values: readonly StoredPayloadValue[],
): PayloadPlan {
  const changes: RebuiltValue[] = [];
  const unexplained: RebuiltValue[] = [];
  const withoutPayload: string[] = [];
  let alreadyExact = 0;
  for (const { key, stored, payload } of values) {
    const object = asObject(payload);
    const rebuilt = object === null ? null : column.instantOf(object);
    if (rebuilt === null || Number.isNaN(rebuilt.getTime())) {
      withoutPayload.push(key);
      continue;
    }
    const verdict = payloadVerdict(stored, rebuilt);
    if (verdict === "exact") {
      alreadyExact += 1;
    } else if (verdict === "shifted") {
      changes.push({ key, stored, rebuilt });
    } else {
      unexplained.push({ key, stored, rebuilt });
    }
  }
  return { column, changes, alreadyExact, withoutPayload, unexplained };
}

export function unexplainedReason(plan: PayloadPlan): string {
  const [first] = plan.unexplained;
  const example =
    first === undefined
      ? ""
      : ` For example ${plan.column.key} ${first.key}: ${first.stored.toISOString()} is stored and the payload says ${first.rebuilt.toISOString()}.`;
  return `${String(plan.unexplained.length)} value(s) of ${plan.column.table}.${plan.column.column} differ from their Garmin payload by something else than 0, 1 or 2 hours.${example}`;
}

export function backupInstantOf(backupName: string): Date | null {
  return readBackupName(backupName)?.createdAt ?? null;
}

export interface ColumnCount {
  readonly changed: number;
  readonly alreadyExact?: number;
  readonly asRead?: number;
}

export type CorrectionCounts = Readonly<Record<string, ColumnCount>>;

export function totalChanged(counts: CorrectionCounts): number {
  return Object.values(counts).reduce(
    (total, count) => total + count.changed + (count.asRead ?? 0),
    0,
  );
}

function countLine(name: string, count: ColumnCount): string {
  if (count.alreadyExact === undefined) {
    return `Instants: ${name}: ${String(count.changed)} value(s) changed.`;
  }
  return `Instants: ${name}: ${String(count.changed)} value(s) changed from the Garmin payload, ${String(count.alreadyExact)} already exact, ${String(count.asRead ?? 0)} without the payload field changed as read.`;
}

function holdsNothing(count: ColumnCount): boolean {
  return (
    count.changed === 0 &&
    (count.alreadyExact ?? 0) === 0 &&
    (count.asRead ?? 0) === 0
  );
}

export function countLines(counts: CorrectionCounts): string[] {
  const names = Object.keys(counts).sort();
  const lines = names.flatMap((name) => {
    const count = counts[name];
    return count === undefined || holdsNothing(count)
      ? []
      : [countLine(name, count)];
  });
  const empty = names.filter((name) => {
    const count = counts[name];
    return count !== undefined && holdsNothing(count);
  });
  return empty.length === 0
    ? lines
    : [...lines, `Instants: no value to change in ${empty.join(", ")}.`];
}
