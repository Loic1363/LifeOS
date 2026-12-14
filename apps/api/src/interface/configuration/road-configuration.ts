export type RoadDataSource = "dawarich" | "demo";

export interface RoadConfiguration {
  readonly source: RoadDataSource;
  readonly dawarichUrl: string | null;
  readonly dawarichApiKey: string | null;
}

export const ROAD_CONFIGURATION = Symbol("RoadConfiguration");

export const DAWARICH_URL_VARIABLE = "DAWARICH_URL";
export const DAWARICH_API_KEY_VARIABLE = "DAWARICH_API_KEY";
export const ROAD_DATA_SOURCE_VARIABLE = "ROAD_DATA_SOURCE";
export const DAWARICH_API_KEY_MAX_LENGTH = 120;

const PRINTABLE_WITHOUT_SPACES = /^[\x21-\x7E]+$/;
const PRODUCTION = "production";

type Environment = Readonly<Record<string, string | undefined>>;

function textOf(environment: Environment, name: string): string {
  return environment[name]?.trim() ?? "";
}

function readSource(environment: Environment): RoadDataSource {
  const text = textOf(environment, ROAD_DATA_SOURCE_VARIABLE);
  if (text === "" || text === "dawarich") {
    return "dawarich";
  }
  if (text !== "demo") {
    throw new Error(`${ROAD_DATA_SOURCE_VARIABLE} must be dawarich or demo`);
  }
  if (environment["NODE_ENV"] === PRODUCTION) {
    throw new Error(
      `${ROAD_DATA_SOURCE_VARIABLE}=demo is for the local preview only and is refused in production`,
    );
  }
  return "demo";
}

function refusedUrl(): Error {
  return new Error(
    `${DAWARICH_URL_VARIABLE} must be an http or https address without a user, a password, a query or a fragment`,
  );
}

function readUrl(environment: Environment): string | null {
  const text = textOf(environment, DAWARICH_URL_VARIABLE);
  if (text === "") {
    return null;
  }
  if (!URL.canParse(text)) {
    throw refusedUrl();
  }
  const url = new URL(text);
  if (
    (url.protocol !== "http:" && url.protocol !== "https:") ||
    url.username !== "" ||
    url.password !== "" ||
    url.search !== "" ||
    url.hash !== "" ||
    text.includes("?") ||
    text.includes("#")
  ) {
    throw refusedUrl();
  }
  return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
}

function readKey(environment: Environment): string | null {
  const key = textOf(environment, DAWARICH_API_KEY_VARIABLE);
  if (key === "") {
    return null;
  }
  if (
    key.length > DAWARICH_API_KEY_MAX_LENGTH ||
    !PRINTABLE_WITHOUT_SPACES.test(key)
  ) {
    throw new Error(
      `${DAWARICH_API_KEY_VARIABLE} must be at most ${String(DAWARICH_API_KEY_MAX_LENGTH)} plain characters, without spaces`,
    );
  }
  return key;
}

export function loadRoadConfiguration(
  environment: Environment,
): RoadConfiguration {
  return {
    source: readSource(environment),
    dawarichUrl: readUrl(environment),
    dawarichApiKey: readKey(environment),
  };
}

export function missingDawarichSettings(
  configuration: RoadConfiguration,
): readonly string[] {
  return [
    ...(configuration.dawarichUrl === null ? [DAWARICH_URL_VARIABLE] : []),
    ...(configuration.dawarichApiKey === null
      ? [DAWARICH_API_KEY_VARIABLE]
      : []),
  ];
}
