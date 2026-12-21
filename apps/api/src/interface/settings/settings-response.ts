import { type SettingsResponse, settingsSchema } from "@lifeos/contracts";
import type { Settings } from "../../domain/settings/settings.js";

export function toSettingsResponse(settings: Settings): SettingsResponse {
  return settingsSchema.parse({
    themeId: settings.themeId,
    styleId: settings.styleId,
    language: settings.language,
    drinksLayout: settings.drinksLayout,
  });
}
