import {
  POSTGRES_ADMINISTRATIVE_DATABASE,
  withDatabaseName,
} from "../../test/integration/test-database-url.ts";

export const PREVIEW_DATABASE = "lifeos_preview";
export const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"] as const;

const POSTGRES_PROTOCOLS = ["postgresql:", "postgres:"];

export class PreviewDatabaseRefusal extends Error {
  override readonly name = "PreviewDatabaseRefusal";
}

function parsedUrl(databaseUrl: string): URL {
  try {
    return new URL(databaseUrl);
  } catch {
    throw new PreviewDatabaseRefusal(
      "The database address is not a valid PostgreSQL URL.",
    );
  }
}

function databaseNameIn(url: URL): string {
  return decodeURIComponent(url.pathname.replace(/^\//, ""));
}

function isLocalHost(hostname: string): boolean {
  return LOCAL_HOSTS.some((host) => host === hostname.toLowerCase());
}

export function requirePreviewDatabaseUrl(databaseUrl: string): string {
  const url = parsedUrl(databaseUrl);
  if (!POSTGRES_PROTOCOLS.includes(url.protocol)) {
    throw new PreviewDatabaseRefusal(
      "The preview only works with a PostgreSQL database.",
    );
  }
  if (!isLocalHost(url.hostname)) {
    throw new PreviewDatabaseRefusal(
      `The preview refuses the database server "${url.hostname}": it only works with the PostgreSQL of this computer (localhost).`,
    );
  }
  const name = databaseNameIn(url);
  if (name !== PREVIEW_DATABASE) {
    throw new PreviewDatabaseRefusal(
      `The preview refuses the database "${name}": it only works with ${PREVIEW_DATABASE}.`,
    );
  }
  return databaseUrl;
}

export function previewDatabaseUrlFrom(
  developmentUrl: string | undefined,
): string {
  const configured = developmentUrl?.trim() ?? "";
  if (configured === "") {
    throw new PreviewDatabaseRefusal(
      "DATABASE_URL is missing from .env: copy .env.example to .env and fill in the database settings.",
    );
  }
  parsedUrl(configured);
  return requirePreviewDatabaseUrl(
    withDatabaseName(configured, PREVIEW_DATABASE),
  );
}

export function administrativeUrlOf(previewUrl: string): string {
  return withDatabaseName(
    requirePreviewDatabaseUrl(previewUrl),
    POSTGRES_ADMINISTRATIVE_DATABASE,
  );
}
