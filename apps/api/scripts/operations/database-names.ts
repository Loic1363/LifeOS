import { parseDatabaseUrl } from "../../src/infrastructure/database/utc-session.ts";

export const TEST_SUFFIX = "_test";
export const VERIFY_DATABASE = "lifeos_verify_test";
export const MAINTENANCE_DATABASE = "postgres";

const DATABASE_NAME = /^[a-z_][a-z0-9_]{0,62}$/;
const INCOMING_SUFFIX = "_incoming";
const REPLACED_INFIX = "_before_";

export function isValidDatabaseName(name: string): boolean {
  return DATABASE_NAME.test(name) && name !== MAINTENANCE_DATABASE;
}

export function isTestDatabase(name: string): boolean {
  return name.endsWith(TEST_SUFFIX);
}

export function databaseNameOfUrl(databaseUrl: string): string {
  const name = decodeURIComponent(
    parseDatabaseUrl(databaseUrl).pathname.slice(1),
  );
  if (name === "") {
    throw new Error("DATABASE_URL does not name a database");
  }
  return name;
}

function stamp(instant: Date): string {
  return instant
    .toISOString()
    .slice(0, 19)
    .replaceAll("-", "")
    .replace("T", "")
    .replaceAll(":", "");
}

export function incomingNameOf(target: string): string {
  return `${target}${INCOMING_SUFFIX}`;
}

export function replacedNameOf(target: string, instant: Date): string {
  return `${target}${REPLACED_INFIX}${stamp(instant)}`;
}

export function isReplacedNameOf(target: string, name: string): boolean {
  const prefix = `${target}${REPLACED_INFIX}`;
  return (
    name.startsWith(prefix) &&
    /^\d{14}$/.test(name.slice(prefix.length)) &&
    isValidDatabaseName(name)
  );
}

export function requireDatabaseName(name: string): string {
  if (!isValidDatabaseName(name)) {
    throw new Error(
      `"${name}" is not a database name LifeOS works with: lower-case letters, digits and _ only, 63 characters at most`,
    );
  }
  const longest = Math.max(
    incomingNameOf(name).length,
    replacedNameOf(name, new Date(0)).length,
  );
  if (longest > 63) {
    throw new Error(`"${name}" is too long to be restored safely`);
  }
  return name;
}

export function quotedIdentifier(name: string): string {
  return `"${name.replaceAll('"', '""')}"`;
}

export function quotedLiteral(text: string): string {
  return `'${text.replaceAll("'", "''")}'`;
}
