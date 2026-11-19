import {
  settingsSchema,
  type SettingsInput,
  type SettingsResponse,
} from "@lifeos/contracts";
import { jsonBody, requestJson } from "../http/request";

const SETTINGS = "/settings";

export function fetchSettings(): Promise<SettingsResponse> {
  return requestJson(settingsSchema, SETTINGS);
}

export function putSettings(input: SettingsInput): Promise<SettingsResponse> {
  return requestJson(settingsSchema, SETTINGS, jsonBody("PUT", input));
}
