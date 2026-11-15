import type { Clock } from "../../application/clock.js";
import {
  type GarminSource,
  UNCONFIGURED_GARMIN_SOURCE,
} from "../../application/garmin/garmin-source.js";
import {
  type FetchFunction,
  GarminHttp,
  type Pause,
  waitFor,
} from "./garmin-http.js";
import { GarminPersonalApiClient } from "./garmin-personal-api-client.js";
import { GarminTokenSource } from "./garmin-token-source.js";

export const GARMIN_REQUEST_PAUSE_MILLISECONDS = 1000;
export const GARMIN_REQUEST_TIMEOUT_MILLISECONDS = 30_000;

export interface GarminSourceSettings {
  readonly apiKey: string | null;
  readonly baseUrl: string;
  readonly fetch?: FetchFunction;
  readonly pause?: Pause;
}

export function createGarminSource(
  settings: GarminSourceSettings,
  clock: Clock,
): GarminSource {
  if (settings.apiKey === null) {
    return UNCONFIGURED_GARMIN_SOURCE;
  }
  const http = new GarminHttp({
    baseUrl: settings.baseUrl,
    fetch: settings.fetch ?? ((url, init) => fetch(url, init)),
    pause: settings.pause ?? waitFor,
    pauseMilliseconds: GARMIN_REQUEST_PAUSE_MILLISECONDS,
    timeoutMilliseconds: GARMIN_REQUEST_TIMEOUT_MILLISECONDS,
  });
  return new GarminPersonalApiClient(
    http,
    new GarminTokenSource(http, settings.apiKey, clock),
  );
}
