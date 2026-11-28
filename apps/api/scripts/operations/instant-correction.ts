import { Client } from "pg";
import {
  SESSION_TIME_ZONE,
  withUtcSession,
} from "../../src/infrastructure/database/utc-session.ts";
import { quotedIdentifier, quotedLiteral } from "./database-names.ts";
import {
  AS_READ_COLUMNS,
  INSTANT_COLUMNS,
  type InstantColumn,
  inventoryDifference,
} from "./instant-columns.ts";
import {
  type ColumnCount,
  type CorrectionCounts,
  InstantsDoubt,
  PAYLOAD_COLUMNS,
  type PayloadColumn,
  type PayloadPlan,
  SHIFTED_TIME_ZONE,
  asReadExpression,
  asReadStatement,
  backupInstantOf,
  countLines,
  lockStatement,
  payloadPlan,
  sessionZoneKind,
  totalChanged,
  unexplainedReason,
} from "./instant-correction-rules.ts";

export type InstantsOutcome = "corrected" | "not_needed";

export interface InstantsSettlement {
  readonly outcome: InstantsOutcome;
  readonly settledBefore: boolean;
  readonly sessionTimeZone: string;
  readonly counts: CorrectionCounts;
  readonly sessionsEnded: number | null;
}

export interface SettleRequest {
  readonly databaseUrl: string;
  readonly createdByThisVersion: boolean;
  readonly say: (line: string) => void;
}

interface RecordRow {
  readonly decided_at: Date;
  readonly outcome: InstantsOutcome;
  readonly session_time_zone: string;
  readonly database_time_zone: string | null;
  readonly sessions_ended: number | null;
  readonly values_changed: CorrectionCounts;
}

interface StoredValueRow {
  readonly key: string;
  readonly stored: Date;
  readonly payload: unknown;
}

interface FreshStartRow {
  readonly id: number;
  readonly backup_name: string;
  readonly backup_created_at: Date;
}

const MISSING_TABLE = "42P01";
const RECORD_TABLE = "instant_correction";

function codeOf(error: unknown): string | null {
  if (typeof error === "object" && error !== null && "code" in error) {
    return typeof error.code === "string" ? error.code : null;
  }
  return null;
}

async function recordOf(session: Client): Promise<RecordRow | null> {
  try {
    const { rows } = await session.query<RecordRow>(
      `SELECT "decided_at", "outcome", "session_time_zone", "database_time_zone", "sessions_ended", "values_changed" FROM ${quotedIdentifier(RECORD_TABLE)} WHERE "id" = 1`,
    );
    return rows[0] ?? null;
  } catch (error) {
    if (codeOf(error) === MISSING_TABLE) {
      throw new InstantsDoubt(
        `the table ${RECORD_TABLE} is missing, so the migrations of this version were not applied.`,
      );
    }
    throw error;
  }
}

export async function unaskedSessionZone(databaseUrl: string): Promise<string> {
  const unasked = new Client({ connectionString: databaseUrl });
  await unasked.connect();
  try {
    const { rows } = await unasked.query<{ zone: string }>(
      "SELECT current_setting('TimeZone') AS zone",
    );
    const zone = rows[0]?.zone;
    if (zone === undefined || zone.trim() === "") {
      throw new InstantsDoubt(
        "the time zone of a session that asks for none could not be read.",
      );
    }
    return zone;
  } finally {
    await unasked.end();
  }
}

async function requireKnownColumns(session: Client): Promise<void> {
  const { rows } = await session.query<InstantColumn>(
    `SELECT table_name AS "table", column_name AS "column" FROM information_schema.columns WHERE table_schema = 'public' AND data_type = 'timestamp with time zone'`,
  );
  const { unclassified, missing } = inventoryDifference(rows);
  if (unclassified.length > 0) {
    throw new InstantsDoubt(
      `the database holds instants this version does not know: ${unclassified.join(", ")}.`,
    );
  }
  if (missing.length > 0) {
    throw new InstantsDoubt(
      `the database lacks instants this version expects: ${missing.join(", ")}.`,
    );
  }
}

async function payloadPlanOf(
  session: Client,
  column: PayloadColumn,
): Promise<PayloadPlan> {
  const name = quotedIdentifier(column.column);
  const { rows } = await session.query<StoredValueRow>(
    `SELECT ${quotedIdentifier(column.key)}::text AS key, ${name} AS stored, "raw_payload" AS payload FROM ${quotedIdentifier(column.table)} WHERE ${name} IS NOT NULL ORDER BY 1`,
  );
  return payloadPlan(column, rows);
}

async function payloadPlans(session: Client): Promise<PayloadPlan[]> {
  const plans: PayloadPlan[] = [];
  for (const column of PAYLOAD_COLUMNS) {
    plans.push(await payloadPlanOf(session, column));
  }
  return plans;
}

function requireExplained(plans: readonly PayloadPlan[]): void {
  const doubtful = plans.find((plan) => plan.unexplained.length > 0);
  if (doubtful !== undefined) {
    throw new InstantsDoubt(unexplainedReason(doubtful));
  }
}

async function applyPayloadPlan(
  session: Client,
  plan: PayloadPlan,
): Promise<ColumnCount> {
  const { table, column, key, keyType } = plan.column;
  const target = `UPDATE ${quotedIdentifier(table)} SET ${quotedIdentifier(column)}`;
  const row = `WHERE ${quotedIdentifier(key)} = $1::${keyType}`;
  for (const change of plan.changes) {
    await session.query(`${target} = $2::timestamptz ${row}`, [
      change.key,
      change.rebuilt.toISOString(),
    ]);
  }
  for (const withoutPayload of plan.withoutPayload) {
    await session.query(`${target} = ${asReadExpression(column)} ${row}`, [
      withoutPayload,
    ]);
  }
  return {
    changed: plan.changes.length,
    alreadyExact: plan.alreadyExact,
    asRead: plan.withoutPayload.length,
  };
}

async function correctAsRead(
  session: Client,
  table: string,
  columns: readonly string[],
): Promise<Record<string, ColumnCount>> {
  const { rows } = await session.query<Record<string, string>>(
    asReadStatement(table, columns),
  );
  const [counted] = rows;
  return Object.fromEntries(
    columns.map((column) => [
      `${table}.${column}`,
      { changed: Number(counted?.[column] ?? 0) },
    ]),
  );
}

async function requireExactFreshStarts(session: Client): Promise<void> {
  const { rows } = await session.query<FreshStartRow>(
    `SELECT "id", "backup_name", "backup_created_at" FROM "fresh_start" ORDER BY "id"`,
  );
  for (const row of rows) {
    const named = backupInstantOf(row.backup_name);
    if (named === null) {
      throw new InstantsDoubt(
        `the fresh start ${String(row.id)} names a backup whose time cannot be read: ${row.backup_name}.`,
      );
    }
    if (named.getTime() !== row.backup_created_at.getTime()) {
      throw new InstantsDoubt(
        `the fresh start ${String(row.id)} holds ${row.backup_created_at.toISOString()} as the time of its backup, whose name says ${named.toISOString()}.`,
      );
    }
  }
}

async function requireExactPayloadInstants(session: Client): Promise<void> {
  const plans = await payloadPlans(session);
  requireExplained(plans);
  const shifted = plans.find((plan) => plan.changes.length > 0);
  if (shifted !== undefined) {
    throw new InstantsDoubt(
      `sessions of this database run in ${SESSION_TIME_ZONE}, yet ${String(shifted.changes.length)} value(s) of ${shifted.column.table}.${shifted.column.column} are earlier than their Garmin payload.`,
    );
  }
}

async function endOtherSessions(session: Client): Promise<number> {
  const { rows } = await session.query<{ ended: string }>(
    `SELECT count(*) FILTER (WHERE pg_terminate_backend(pid)) AS ended FROM pg_stat_activity WHERE datname = current_database() AND pid <> pg_backend_pid() AND backend_type = 'client backend'`,
  );
  return Number(rows[0]?.ended ?? 0);
}

async function recordSessionsEnded(
  session: Client,
  ended: number,
): Promise<void> {
  await session.query(
    `UPDATE ${quotedIdentifier(RECORD_TABLE)} SET "sessions_ended" = $1 WHERE "id" = 1`,
    [ended],
  );
}

async function insertRecord(
  session: Client,
  outcome: InstantsOutcome,
  zone: string,
): Promise<void> {
  await session.query(
    `INSERT INTO ${quotedIdentifier(RECORD_TABLE)} ("id", "decided_at", "outcome", "session_time_zone", "database_time_zone", "values_changed") VALUES (1, now(), $1, $2, $3, '{}'::jsonb)`,
    [outcome, zone, outcome === "corrected" ? SESSION_TIME_ZONE : null],
  );
}

async function databaseNameOf(session: Client): Promise<string> {
  const { rows } = await session.query<{ name: string }>(
    "SELECT current_database() AS name",
  );
  const name = rows[0]?.name;
  if (name === undefined) {
    throw new InstantsDoubt("the name of the database could not be read.");
  }
  return name;
}

function correctedTables(): string[] {
  return [
    ...new Set(
      INSTANT_COLUMNS.filter((column) => column.rule !== "untouched").map(
        (column) => column.table,
      ),
    ),
  ];
}

async function giveDatabaseItsDefaultZone(session: Client): Promise<void> {
  await session.query(
    `ALTER DATABASE ${quotedIdentifier(await databaseNameOf(session))} SET timezone TO ${quotedLiteral(SESSION_TIME_ZONE)}`,
  );
}

interface Correction {
  readonly counts: CorrectionCounts;
  readonly endedInside: number;
}

async function correct(session: Client, zone: string): Promise<Correction> {
  await insertRecord(session, "corrected", zone);
  await session.query(lockStatement(correctedTables()));
  const plans = await payloadPlans(session);
  requireExplained(plans);
  const counts: Record<string, ColumnCount> = {};
  for (const plan of plans) {
    counts[`${plan.column.table}.${plan.column.column}`] =
      await applyPayloadPlan(session, plan);
  }
  for (const [table, columns] of Object.entries(AS_READ_COLUMNS)) {
    Object.assign(counts, await correctAsRead(session, table, columns));
  }
  await requireExactFreshStarts(session);
  await session.query(
    `UPDATE ${quotedIdentifier(RECORD_TABLE)} SET "values_changed" = $1::jsonb WHERE "id" = 1`,
    [JSON.stringify(counts)],
  );
  await giveDatabaseItsDefaultZone(session);
  return { counts, endedInside: await endOtherSessions(session) };
}

async function inOneTransaction<T>(
  session: Client,
  work: () => Promise<T>,
): Promise<T> {
  await session.query("BEGIN");
  try {
    const result = await work();
    await session.query("COMMIT");
    return result;
  } catch (error) {
    await session.query("ROLLBACK");
    throw error;
  }
}

async function finishEndingSessions(
  session: Client,
  endedInside: number,
): Promise<number> {
  const ended = endedInside + (await endOtherSessions(session));
  await recordSessionsEnded(session, ended);
  return ended;
}

async function keepRecordedDefaultZone(
  session: Client,
  record: RecordRow,
  databaseUrl: string,
  say: SettleRequest["say"],
): Promise<void> {
  if (record.database_time_zone === null) {
    return;
  }
  const zone = await unaskedSessionZone(databaseUrl);
  if (sessionZoneKind(zone) === "utc") {
    return;
  }
  await giveDatabaseItsDefaultZone(session);
  say(
    `Instants: this database was restored or copied since its correction and had ${zone} as its default time zone again; it is ${SESSION_TIME_ZONE} again.`,
  );
}

async function settledBefore(
  session: Client,
  record: RecordRow,
  databaseUrl: string,
  say: SettleRequest["say"],
): Promise<InstantsSettlement> {
  await keepRecordedDefaultZone(session, record, databaseUrl, say);
  const sessionsEnded =
    record.outcome === "corrected" && record.sessions_ended === null
      ? await finishEndingSessions(session, 0)
      : record.sessions_ended;
  say(
    record.outcome === "corrected"
      ? `Instants: already corrected on ${record.decided_at.toISOString()}; nothing to do.`
      : `Instants: found exact on ${record.decided_at.toISOString()}; nothing to do.`,
  );
  return {
    outcome: record.outcome,
    settledBefore: true,
    sessionTimeZone: record.session_time_zone,
    counts: record.values_changed,
    sessionsEnded,
  };
}

async function settleUtc(
  session: Client,
  zone: string,
  say: SettleRequest["say"],
): Promise<InstantsSettlement> {
  await inOneTransaction(session, async () => {
    await insertRecord(session, "not_needed", zone);
    await requireExactFreshStarts(session);
    await requireExactPayloadInstants(session);
  });
  say(
    `Instants: sessions of this database have always run in UTC (${zone}), so its instants are exact; nothing was changed.`,
  );
  return {
    outcome: "not_needed",
    settledBefore: false,
    sessionTimeZone: zone,
    counts: {},
    sessionsEnded: null,
  };
}

async function settleCreatedNow(
  session: Client,
  say: SettleRequest["say"],
): Promise<InstantsSettlement> {
  await inOneTransaction(session, () =>
    insertRecord(session, "not_needed", SESSION_TIME_ZONE),
  );
  say(
    `Instants: this database was created by this version, whose sessions run in ${SESSION_TIME_ZONE}; nothing to correct.`,
  );
  return {
    outcome: "not_needed",
    settledBefore: false,
    sessionTimeZone: SESSION_TIME_ZONE,
    counts: {},
    sessionsEnded: null,
  };
}

async function settleShifted(
  session: Client,
  zone: string,
  say: SettleRequest["say"],
): Promise<InstantsSettlement> {
  say(
    `Instants: sessions that ask for no time zone run in ${zone} on this database, so the instants stored through them are corrected once.`,
  );
  const { counts, endedInside } = await inOneTransaction(session, () =>
    correct(session, zone),
  );
  for (const line of countLines(counts)) {
    say(line);
  }
  const sessionsEnded = await finishEndingSessions(session, endedInside);
  say(
    `Instants: ${String(totalChanged(counts))} value(s) changed in one transaction. The default time zone of the database is now ${SESSION_TIME_ZONE}, and ${String(sessionsEnded)} other session(s) of it were ended.`,
  );
  return {
    outcome: "corrected",
    settledBefore: false,
    sessionTimeZone: zone,
    counts,
    sessionsEnded,
  };
}

export async function settleInstants(
  request: SettleRequest,
): Promise<InstantsSettlement> {
  const session = new Client({
    connectionString: withUtcSession(request.databaseUrl),
  });
  await session.connect();
  try {
    const record = await recordOf(session);
    if (record !== null) {
      return await settledBefore(
        session,
        record,
        request.databaseUrl,
        request.say,
      );
    }
    if (request.createdByThisVersion) {
      return await settleCreatedNow(session, request.say);
    }
    const zone = await unaskedSessionZone(request.databaseUrl);
    const kind = sessionZoneKind(zone);
    if (kind === "unknown") {
      throw new InstantsDoubt(
        `sessions that ask for no time zone run in ${zone} on this database, and the correction only knows UTC and ${SHIFTED_TIME_ZONE}.`,
      );
    }
    await requireKnownColumns(session);
    return kind === "utc"
      ? await settleUtc(session, zone, request.say)
      : await settleShifted(session, zone, request.say);
  } finally {
    await session.end();
  }
}
