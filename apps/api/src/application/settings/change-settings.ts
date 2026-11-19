import {
  type Settings,
  createSettings,
} from "../../domain/settings/settings.js";
import { InvalidInputError } from "../invalid-input-error.js";
import type { SettingsRepository } from "./settings-repository.js";

export class ChangeSettings {
  constructor(private readonly settings: SettingsRepository) {}

  async execute(draft: Settings): Promise<Settings> {
    const created = createSettings(draft);
    if (!created.ok) {
      throw new InvalidInputError(created.issues);
    }
    await this.settings.save(created.value);
    return created.value;
  }
}
