import type { Language } from "../../domain/language/language.js";
import type { SettingsRepository } from "./settings-repository.js";

export class ChooseLanguage {
  constructor(private readonly settings: Pick<SettingsRepository, "load">) {}

  async execute(asked?: Language): Promise<Language> {
    return asked ?? (await this.settings.load()).language;
  }
}
