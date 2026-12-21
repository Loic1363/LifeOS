import type { CalendarDate } from "../calendar/calendar-date.js";
import { DEFAULT_LANGUAGE, type Language } from "../language/language.js";
import { DEFAULT_DRINKS_LAYOUT, type DrinksLayout } from "./drinks-layout.js";
import { IssueCollector, type Validated } from "../validation/issue.js";

export const DEFAULT_THEME_ID = "default";
export const THEME_ID_MAX_LENGTH = 40;
export const THEME_ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const DEFAULT_STYLE_ID = "atlas";
export const STYLE_ID_MAX_LENGTH = THEME_ID_MAX_LENGTH;

export const THEME_ID_MESSAGE = `must be lower-case words joined by hyphens, at most ${String(THEME_ID_MAX_LENGTH)} characters`;
export const STYLE_ID_MESSAGE = `must be lower-case words joined by hyphens, at most ${String(STYLE_ID_MAX_LENGTH)} characters`;

export interface Settings {
  readonly themeId: string;
  readonly styleId: string;
  readonly language: Language;
  readonly drinksLayout: DrinksLayout;
  readonly statisticsFrom: CalendarDate | null;
}

export type SettingsChange = Partial<
  Pick<Settings, "themeId" | "styleId" | "language" | "drinksLayout">
>;

export const DEFAULT_SETTINGS: Settings = {
  themeId: DEFAULT_THEME_ID,
  styleId: DEFAULT_STYLE_ID,
  language: DEFAULT_LANGUAGE,
  drinksLayout: DEFAULT_DRINKS_LAYOUT,
  statisticsFrom: null,
};

const THEME_ID_PATH = ["themeId"];
const STYLE_ID_PATH = ["styleId"];

function isSlug(text: string, maxLength: number): boolean {
  return text.length <= maxLength && THEME_ID_PATTERN.test(text);
}

export function isThemeId(text: string): boolean {
  return isSlug(text, THEME_ID_MAX_LENGTH);
}

export function isStyleId(text: string): boolean {
  return isSlug(text, STYLE_ID_MAX_LENGTH);
}

export function createSettings(draft: Settings): Validated<Settings> {
  const issues = new IssueCollector();
  if (!isThemeId(draft.themeId)) {
    issues.add(THEME_ID_PATH, THEME_ID_MESSAGE);
  }
  if (!isStyleId(draft.styleId)) {
    issues.add(STYLE_ID_PATH, STYLE_ID_MESSAGE);
  }
  return issues.result(() => ({
    themeId: draft.themeId,
    styleId: draft.styleId,
    language: draft.language,
    drinksLayout: draft.drinksLayout,
    statisticsFrom: draft.statisticsFrom,
  }));
}

export function changedSettings(
  current: Settings,
  change: SettingsChange,
): Validated<Settings> {
  return createSettings({
    themeId: change.themeId ?? current.themeId,
    styleId: change.styleId ?? current.styleId,
    language: change.language ?? current.language,
    drinksLayout: change.drinksLayout ?? current.drinksLayout,
    statisticsFrom: current.statisticsFrom,
  });
}
