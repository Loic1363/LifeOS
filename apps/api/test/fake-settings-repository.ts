import type { SettingsRepository } from "../src/application/settings/settings-repository.js";
import {
  DEFAULT_SETTINGS,
  type Settings,
} from "../src/domain/settings/settings.js";

export class FakeSettingsRepository implements SettingsRepository {
  constructor(private settings: Settings = DEFAULT_SETTINGS) {}

  load(): Promise<Settings> {
    return Promise.resolve(this.settings);
  }

  save(settings: Settings): Promise<void> {
    this.settings = settings;
    return Promise.resolve();
  }
}
