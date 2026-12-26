import { join } from "node:path";
import {
  SESSION_TIME_ZONE,
  parseDatabaseUrl,
} from "../../src/infrastructure/database/utc-session.ts";
import type { PostgresClientKind } from "./operations-environment.ts";

export type PostgresProgram = "pg_dump" | "psql";

export interface Invocation {
  readonly file: string;
  readonly args: readonly string[];
  readonly env: Readonly<Record<string, string | undefined>>;
}

export interface InvocationOptions {
  readonly readOnly?: boolean;
}

export interface PostgresClient {
  readonly kind: PostgresClientKind;
  invocation(
    program: PostgresProgram,
    database: string,
    args: readonly string[],
    options?: InvocationOptions,
  ): Invocation;
}

const READ_ONLY_OPTIONS = "-c default_transaction_read_only=on";
const DEFAULT_PORT = "5432";

function userOf(url: URL): string {
  const user = decodeURIComponent(url.username);
  if (user === "") {
    throw new Error("DATABASE_URL must name a user");
  }
  return user;
}

export function localPostgresClient(databaseUrl: string): PostgresClient {
  const url = parseDatabaseUrl(databaseUrl);
  return {
    kind: "local",
    invocation(program, database, args, options = {}) {
      return {
        file: program,
        args: [...args, "--dbname", database],
        env: {
          ...process.env,
          PGHOST: url.hostname,
          PGPORT: url.port === "" ? DEFAULT_PORT : url.port,
          PGUSER: userOf(url),
          PGPASSWORD: decodeURIComponent(url.password),
          PGTZ: SESSION_TIME_ZONE,
          PGOPTIONS: options.readOnly === true ? READ_ONLY_OPTIONS : undefined,
        },
      };
    },
  };
}

export function developmentPostgresClient(
  databaseUrl: string,
  repositoryRoot: string,
): PostgresClient {
  const user = userOf(parseDatabaseUrl(databaseUrl));
  return {
    kind: "development",
    invocation(program, database, args, options = {}) {
      return {
        file: "docker",
        args: [
          "compose",
          "-f",
          join(repositoryRoot, "infra", "compose.dev.yaml"),
          "--env-file",
          join(repositoryRoot, ".env"),
          "exec",
          "-T",
          "-e",
          `PGTZ=${SESSION_TIME_ZONE}`,
          ...(options.readOnly === true
            ? ["-e", `PGOPTIONS=${READ_ONLY_OPTIONS}`]
            : []),
          "postgres",
          program,
          "--username",
          user,
          ...args,
          "--dbname",
          database,
        ],
        env: process.env,
      };
    },
  };
}

export function postgresClientFor(
  kind: PostgresClientKind,
  databaseUrl: string,
  repositoryRoot: string,
): PostgresClient {
  return kind === "local"
    ? localPostgresClient(databaseUrl)
    : developmentPostgresClient(databaseUrl, repositoryRoot);
}
