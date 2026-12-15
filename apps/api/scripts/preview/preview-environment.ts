import { previewDatabaseUrlFrom } from "./preview-database.ts";

type Environment = Readonly<Record<string, string | undefined>>;

export const WEB_PORT = 5173;
export const DEFAULT_API_PORT = 3000;
export const CLOSED_PROXY = "http://127.0.0.1:9";
export const LOCAL_ADDRESSES = "localhost,127.0.0.1,::1";
export const YOUTUBE_HOSTS_LET_THROUGH = [
  "www.googleapis.com",
  "www.youtube.com",
] as const;
export const HOSTS_NOT_PROXIED = [
  LOCAL_ADDRESSES,
  ...YOUTUBE_HOSTS_LET_THROUGH,
].join(",");
export const YOUTUBE_API_KEY_VARIABLE = "YOUTUBE_API_KEY";
export const ROAD_DATA_SOURCE_VARIABLE = "ROAD_DATA_SOURCE";
export const PREVIEW_ROAD_DATA_SOURCE = "demo";
export const ROAD_MAP_FILE_VARIABLE = "ROAD_MAP_FILE";
export const PREVIEW_ROAD_MAP_FILE =
  "apps/api/scripts/preview/demo/map/christchurch.pmtiles";

export const OUTBOUND_VARIABLES_CLEARED = [
  "GARMIN_PERSONAL_API_KEY",
  "GARMIN_PERSONAL_API_KEY_EXPIRES",
  "GARMIN_API_BASE_URL",
  "DEEPL_API_KEY",
  "MYMEMORY_CONTACT",
  "OPEN_LIBRARY_CONTACT",
  "LIFEOS_RELEASES_REPOSITORY",
  "LIFEOS_RELEASES_API_URL",
  "UPDATER_URL",
  "UPDATER_SECRET_FILE",
  "FILES_ROOT",
  "DAWARICH_URL",
  "DAWARICH_API_KEY",
] as const;

const HIGHEST_PORT = 65535;

export interface PreviewSettings {
  readonly databaseUrl: string;
  readonly apiPort: number;
  readonly webPort: number;
}

function apiPortOf(environment: Environment): number {
  const text = environment["API_PORT"]?.trim() ?? "";
  if (text === "") {
    return DEFAULT_API_PORT;
  }
  const port = Number(text);
  if (!Number.isInteger(port) || port < 1 || port > HIGHEST_PORT) {
    throw new Error(
      `API_PORT in .env must be a port number between 1 and ${String(HIGHEST_PORT)}, not "${text}".`,
    );
  }
  if (port === WEB_PORT) {
    throw new Error(
      `API_PORT in .env is ${String(WEB_PORT)}, the port of the web app: choose another port for the API.`,
    );
  }
  return port;
}

export function previewSettingsFrom(environment: Environment): PreviewSettings {
  return {
    databaseUrl: previewDatabaseUrlFrom(environment["DATABASE_URL"]),
    apiPort: apiPortOf(environment),
    webPort: WEB_PORT,
  };
}

function clearedOutboundVariables(): Record<string, string> {
  return Object.fromEntries(
    OUTBOUND_VARIABLES_CLEARED.map((name) => [name, ""]),
  );
}

export function apiEnvironment(
  base: Environment,
  settings: PreviewSettings,
): Record<string, string> {
  return {
    ...definedOnly(base),
    ...clearedOutboundVariables(),
    DATABASE_URL: settings.databaseUrl,
    API_PORT: String(settings.apiPort),
    GARMIN_SYNC_INTERVAL_MINUTES: "0",
    [ROAD_DATA_SOURCE_VARIABLE]: PREVIEW_ROAD_DATA_SOURCE,
    [ROAD_MAP_FILE_VARIABLE]: PREVIEW_ROAD_MAP_FILE,
    NODE_ENV: "development",
    NODE_USE_ENV_PROXY: "1",
    HTTP_PROXY: CLOSED_PROXY,
    HTTPS_PROXY: CLOSED_PROXY,
    NO_PROXY: HOSTS_NOT_PROXIED,
  };
}

export function webEnvironment(
  base: Environment,
  settings: PreviewSettings,
): Record<string, string> {
  return {
    ...definedOnly(base),
    API_PORT: String(settings.apiPort),
  };
}

function definedOnly(environment: Environment): Record<string, string> {
  return Object.fromEntries(
    Object.entries(environment).flatMap(([name, value]) =>
      value === undefined ? [] : [[name, value]],
    ),
  );
}
