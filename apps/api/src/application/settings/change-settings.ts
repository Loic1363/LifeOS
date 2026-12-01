import {
  type Settings,
  type SettingsChange,
  changedSettings,
} from "../../domain/settings/settings.js";
import { InvalidInputError } from "../invalid-input-error.js";
import type { SettingsRepository } from "./settings-repository.js";

export class ChangeSettings {
  constructor(private readonly settings: SettingsRepository) {}

  async execute(change: SettingsChange): Promise<Settings> {
    const changed = changedSettings(await this.settings.load(), change);
    if (!changed.ok) {
      throw new InvalidInputError(changed.issues);
    }
    await this.settings.save(changed.value);
    return changed.value;
  }
}
