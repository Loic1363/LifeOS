import { DEFAULT_LANGUAGE, type Language } from "../language";
import { settingsWithin, type DataClient } from "../data";
import {
  DEFAULT_STYLE_ID,
  defaultTheme,
  readFirstLanguage,
  readFirstPaint,
  readFirstStyle,
  type FirstPaintStorage,
} from "../style";

export const FIRST_SETTINGS_WAIT_MILLISECONDS = 1500;

export interface FirstAppearance {
  readonly themeId: string;
  readonly styleId: string;
  readonly language: Language;
}

export interface FirstAppearanceSources {
  readonly storage: FirstPaintStorage;
  readonly client: DataClient;
  readonly waitMilliseconds?: number;
}

export async function firstAppearance({
  storage,
  client,
  waitMilliseconds = FIRST_SETTINGS_WAIT_MILLISECONDS,
}: FirstAppearanceSources): Promise<FirstAppearance> {
  const keptThemeId = readFirstPaint(storage)?.themeId ?? null;
  const keptStyleId = readFirstStyle(storage);
  const keptLanguage = readFirstLanguage(storage);
  if (keptThemeId !== null && keptStyleId !== null && keptLanguage !== null) {
    return {
      themeId: keptThemeId,
      styleId: keptStyleId,
      language: keptLanguage,
    };
  }
  const settings = await settingsWithin(client, waitMilliseconds);
  return {
    themeId: keptThemeId ?? settings?.themeId ?? defaultTheme.id,
    styleId: keptStyleId ?? settings?.styleId ?? DEFAULT_STYLE_ID,
    language: keptLanguage ?? settings?.language ?? DEFAULT_LANGUAGE,
  };
}
