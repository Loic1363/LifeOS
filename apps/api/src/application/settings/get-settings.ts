import type { Settings } from "../../domain/settings/settings.js";
import type { SettingsRepository } from "./settings-repository.js";

export class GetSettings {
  constructor(private readonly settings: SettingsRepository) {}

  execute(): Promise<Settings> {
    return this.settings.load();
  }
}
