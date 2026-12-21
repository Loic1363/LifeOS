import type { SettingsRepository } from "../../application/settings/settings-repository.js";
import {
  DEFAULT_LANGUAGE,
  languageNamed,
} from "../../domain/language/language.js";
import {
  DEFAULT_DRINKS_LAYOUT,
  drinksLayoutNamed,
} from "../../domain/settings/drinks-layout.js";
import {
  DEFAULT_SETTINGS,
  type Settings,
} from "../../domain/settings/settings.js";
import { fromDateColumn, toDateColumn } from "./calendar-date-column.js";
import type { PrismaClient } from "./generated/prisma/client.js";

export const SETTINGS_ROW_ID = 1;

export class PrismaSettingsRepository implements SettingsRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async load(): Promise<Settings> {
    const row = await this.prisma.appSettings.findUnique({
      where: { id: SETTINGS_ROW_ID },
    });
    return row === null
      ? DEFAULT_SETTINGS
      : {
          themeId: row.themeId,
          styleId: row.styleId,
          language: languageNamed(row.language) ?? DEFAULT_LANGUAGE,
          drinksLayout:
            drinksLayoutNamed(row.drinksLayout) ?? DEFAULT_DRINKS_LAYOUT,
          statisticsFrom:
            row.statisticsFrom === null
              ? null
              : fromDateColumn(row.statisticsFrom),
        };
  }

  async save(settings: Settings): Promise<void> {
    const columns = {
      themeId: settings.themeId,
      styleId: settings.styleId,
      language: settings.language,
      drinksLayout: settings.drinksLayout,
      statisticsFrom:
        settings.statisticsFrom === null
          ? null
          : toDateColumn(settings.statisticsFrom),
    };
    await this.prisma.appSettings.upsert({
      where: { id: SETTINGS_ROW_ID },
      create: { id: SETTINGS_ROW_ID, ...columns },
      update: columns,
    });
  }
}
