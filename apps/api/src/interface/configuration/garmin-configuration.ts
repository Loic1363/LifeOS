import {
  type CalendarDate,
  parseCalendarDate,
} from "../../domain/calendar/calendar-date.js";

export interface GarminConfiguration {
  readonly apiKey: string | null;
  readonly keyExpiresOn: CalendarDate | null;
  readonly syncIntervalMinutes: number;
  readonly baseUrl: string;
}

export const GARMIN_CONFIGURATION = Symbol("GarminConfiguration");

export const GARMIN_API_KEY_VARIABLE = "GARMIN_PERSONAL_API_KEY";
export const GARMIN_KEY_EXPIRY_VARIABLE = "GARMIN_PERSONAL_API_KEY_EXPIRES";
export const GARMIN_SYNC_INTERVAL_VARIABLE = "GARMIN_SYNC_INTERVAL_MINUTES";
export const GARMIN_BASE_URL_VARIABLE = "GARMIN_API_BASE_URL";

export const DEFAULT_GARMIN_SYNC_INTERVAL_MINUTES = 180;
export const DEFAULT_GARMIN_BASE_URL = "https://personal.connectapi.garmin.com";

const LONGEST_SYNC_INTERVAL_MINUTES = 7 * 24 * 60;

type Environment = Readonly<Record<string, string | undefined>>;

function readOptional(environment: Environment, name: string): string | null {
  const value = environment[name]?.trim() ?? "";
  return value === "" ? null : value;
}

function readExpiry(environment: Environment): CalendarDate | null {
  const text = readOptional(environment, GARMIN_KEY_EXPIRY_VARIABLE);
  if (text === null) {
    return null;
  }
  const parsed = parseCalendarDate(text);
  if (!parsed.ok) {
    throw new Error(
      `${GARMIN_KEY_EXPIRY_VARIABLE} must be a calendar date in YYYY-MM-DD format`,
    );
  }
  return parsed.value;
}

function readInterval(environment: Environment): number {
  const text = readOptional(environment, GARMIN_SYNC_INTERVAL_VARIABLE);
  if (text === null) {
    return DEFAULT_GARMIN_SYNC_INTERVAL_MINUTES;
  }
  const minutes = Number(text);
  if (
    !Number.isInteger(minutes) ||
    minutes < 0 ||
    minutes > LONGEST_SYNC_INTERVAL_MINUTES
  ) {
    throw new Error(
      `${GARMIN_SYNC_INTERVAL_VARIABLE} must be an integer between 0 and ${String(LONGEST_SYNC_INTERVAL_MINUTES)}`,
    );
  }
  return minutes;
}

function readBaseUrl(environment: Environment): string {
  const text = readOptional(environment, GARMIN_BASE_URL_VARIABLE);
  if (text === null) {
    return DEFAULT_GARMIN_BASE_URL;
  }
  if (!URL.canParse(text) || !/^https?:$/.test(new URL(text).protocol)) {
    throw new Error(`${GARMIN_BASE_URL_VARIABLE} must be an http(s) URL`);
  }
  return text.replace(/\/+$/, "");
}

export function loadGarminConfiguration(
  environment: Environment,
): GarminConfiguration {
  return {
    apiKey: readOptional(environment, GARMIN_API_KEY_VARIABLE),
    keyExpiresOn: readExpiry(environment),
    syncIntervalMinutes: readInterval(environment),
    baseUrl: readBaseUrl(environment),
  };
}
