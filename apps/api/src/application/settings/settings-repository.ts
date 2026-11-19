import type { Settings } from "../../domain/settings/settings.js";

export interface SettingsRepository {
  load(): Promise<Settings>;
  save(settings: Settings): Promise<void>;
}

export const SETTINGS_REPOSITORY = Symbol("SettingsRepository");
