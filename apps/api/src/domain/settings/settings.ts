import { type Validated, invalidField, valid } from "../validation/issue.js";

export const DEFAULT_THEME_ID = "default";
export const THEME_ID_MAX_LENGTH = 40;
export const THEME_ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const THEME_ID_MESSAGE = `must be lower-case words joined by hyphens, at most ${String(THEME_ID_MAX_LENGTH)} characters`;

export interface Settings {
  readonly themeId: string;
}

export const DEFAULT_SETTINGS: Settings = { themeId: DEFAULT_THEME_ID };

const THEME_ID_PATH = ["themeId"];

export function isThemeId(text: string): boolean {
  return text.length <= THEME_ID_MAX_LENGTH && THEME_ID_PATTERN.test(text);
}

export function createSettings(draft: Settings): Validated<Settings> {
  return isThemeId(draft.themeId)
    ? valid({ themeId: draft.themeId })
    : invalidField(THEME_ID_PATH, THEME_ID_MESSAGE);
}
