import { parseDatabaseUrl } from "../../src/infrastructure/database/utc-session.ts";

export const TEST_DATABASE_SUFFIX = "_test";

export const POSTGRES_ADMINISTRATIVE_DATABASE = "postgres";

export function databaseNameOf(databaseUrl: string): string {
  const name = parseDatabaseUrl(databaseUrl).pathname.replace(/^\//, "");
  if (name === "") {
    throw new Error("DATABASE_URL does not name a database");
  }
  return name;
}

export function withDatabaseName(databaseUrl: string, name: string): string {
  const url = parseDatabaseUrl(databaseUrl);
  url.pathname = `/${name}`;
  return url.toString();
}

export function resolveTestDatabaseUrl(
  developmentUrl: string | undefined,
): string {
  if (!developmentUrl) {
    throw new Error(
      "DATABASE_URL must be set in the root .env file to run integration tests",
    );
  }
  const developmentName = databaseNameOf(developmentUrl);
  if (developmentName.endsWith(TEST_DATABASE_SUFFIX)) {
    throw new Error(
      `DATABASE_URL already points at ${developmentName}: the development database must not end with ${TEST_DATABASE_SUFFIX}`,
    );
  }
  return withDatabaseName(
    developmentUrl,
    `${developmentName}${TEST_DATABASE_SUFFIX}`,
  );
}

export function requireTestDatabaseUrl(
  databaseUrl: string | undefined,
): string {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL is not set for the integration test run");
  }
  const name = databaseNameOf(databaseUrl);
  if (!name.endsWith(TEST_DATABASE_SUFFIX)) {
    throw new Error(
      `Integration tests refuse to run against ${name}: the database name must end with ${TEST_DATABASE_SUFFIX}`,
    );
  }
  return databaseUrl;
}
