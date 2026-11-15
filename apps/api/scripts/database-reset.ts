import {
  POSTGRES_ADMINISTRATIVE_DATABASE,
  databaseNameOf,
  withDatabaseName,
} from "../test/integration/test-database-url.ts";

type Environment = Readonly<Record<string, string | undefined>>;

export interface DatabaseResetPlan {
  readonly databaseName: string;
  readonly databaseUrl: string;
  readonly administrativeUrl: string;
}

export function planDatabaseReset(environment: Environment): DatabaseResetPlan {
  if (environment["NODE_ENV"] === "production") {
    throw new Error("db:reset refuses to run when NODE_ENV is production");
  }
  const databaseUrl = environment["DATABASE_URL"]?.trim();
  if (!databaseUrl) {
    throw new Error("DATABASE_URL must be set in the root .env file");
  }
  const databaseName = databaseNameOf(databaseUrl);
  if (databaseName === POSTGRES_ADMINISTRATIVE_DATABASE) {
    throw new Error(
      `db:reset refuses to drop the administrative database ${databaseName}`,
    );
  }
  return {
    databaseName,
    databaseUrl,
    administrativeUrl: withDatabaseName(
      databaseUrl,
      POSTGRES_ADMINISTRATIVE_DATABASE,
    ),
  };
}

export function confirmationQuestion(databaseName: string): string {
  return `This drops the database "${databaseName}" and all its data, then recreates it empty.\nType the database name to confirm: `;
}

export function isConfirmed(answer: string, databaseName: string): boolean {
  return answer.trim() === databaseName;
}

export function quotedIdentifier(name: string): string {
  return `"${name.replaceAll('"', '""')}"`;
}
