import { passwordFault } from "../src/domain/files/password-policy.ts";
import { ScryptPasswordHasher } from "../src/infrastructure/files/scrypt-password-hasher.ts";

export interface SqlClient {
  query(sql: string, values?: unknown[]): Promise<unknown>;
}

export interface PasswordHashing {
  hash(password: string): Promise<string>;
}

export const PASSWORDS_DIFFER_MESSAGE = "The two passwords are not the same.";
export const MISSING_TABLES_MESSAGE =
  "The Files tables do not exist in this database yet. Run npm run db:migrate first.";

const UNDEFINED_TABLE_CODE = "42P01";

export function typedPasswordFault(
  first: string,
  second: string,
): string | null {
  if (first !== second) {
    return PASSWORDS_DIFFER_MESSAGE;
  }
  const fault = passwordFault(first);
  return fault === null ? null : `The password ${fault}.`;
}

export function isMissingTable(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === UNDEFINED_TABLE_CODE
  );
}

export function resetReport(databaseName: string): string {
  return `The Files password of the database ${databaseName} was replaced. Every Files session was closed and every lockout was cleared.`;
}

export async function resetFilesPassword(
  client: SqlClient,
  password: string,
  hashing: PasswordHashing = new ScryptPasswordHasher(),
): Promise<void> {
  const passwordHash = await hashing.hash(password);
  await client.query("BEGIN");
  try {
    await client.query(
      `INSERT INTO "files_lock" ("id", "password_hash", "updated_at") VALUES (1, $1, CURRENT_TIMESTAMP)
       ON CONFLICT ("id") DO UPDATE SET "password_hash" = EXCLUDED."password_hash", "updated_at" = CURRENT_TIMESTAMP`,
      [passwordHash],
    );
    await client.query('DELETE FROM "files_session"');
    await client.query('DELETE FROM "files_lock_failure"');
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  }
}
