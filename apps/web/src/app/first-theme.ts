import { settingsWithin, type DataClient } from "../data";
import { defaultTheme, readFirstPaint, type FirstPaintStorage } from "../style";

export const FIRST_SETTINGS_WAIT_MILLISECONDS = 1500;

export interface FirstThemeSources {
  readonly storage: FirstPaintStorage;
  readonly client: DataClient;
  readonly waitMilliseconds?: number;
}

export async function firstThemeId({
  storage,
  client,
  waitMilliseconds = FIRST_SETTINGS_WAIT_MILLISECONDS,
}: FirstThemeSources): Promise<string> {
  const kept = readFirstPaint(storage);
  if (kept !== null) {
    return kept.themeId;
  }
  const settings = await settingsWithin(client, waitMilliseconds);
  return settings?.themeId ?? defaultTheme.id;
}
