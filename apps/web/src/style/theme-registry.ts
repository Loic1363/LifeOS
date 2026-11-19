import type { Theme } from "./tokens/theme";

export const DEFAULT_THEME_ID = "default";
export const THEME_ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const THEME_ID_MAX_LENGTH = 40;
export const RESERVED_THEME_IDS: readonly string[] = [
  "scenes",
  "character",
  "badges",
  "chest",
];

export interface ThemeModule {
  readonly theme?: Theme;
}

export type ThemeModules = Readonly<Record<string, ThemeModule>>;

export interface ThemeRegistry {
  readonly themes: readonly Theme[];
  readonly fallback: Theme;
  readonly find: (themeId: string) => Theme | null;
  readonly resolve: (themeId: string | null) => Theme;
}

function themeOf(path: string, module: ThemeModule): Theme {
  const { theme } = module;
  if (theme === undefined) {
    throw new Error(`The theme file "${path}" must export a "theme"`);
  }
  if (
    !THEME_ID_PATTERN.test(theme.id) ||
    theme.id.length > THEME_ID_MAX_LENGTH
  ) {
    throw new Error(
      `The theme of "${path}" needs an id made of lower-case words joined by hyphens, received "${theme.id}"`,
    );
  }
  if (RESERVED_THEME_IDS.includes(theme.id)) {
    throw new Error(
      `The theme of "${path}" cannot be named "${theme.id}", which is an artwork folder`,
    );
  }
  return theme;
}

function defaultFirst(first: Theme, second: Theme): number {
  if (first.id === DEFAULT_THEME_ID || second.id === DEFAULT_THEME_ID) {
    return first.id === DEFAULT_THEME_ID ? -1 : 1;
  }
  return first.label.localeCompare(second.label);
}

export function themeRegistryOf(modules: ThemeModules): ThemeRegistry {
  const byId = new Map<string, Theme>();
  for (const [path, module] of Object.entries(modules)) {
    const theme = themeOf(path, module);
    if (byId.has(theme.id)) {
      throw new Error(`Two theme files define the theme "${theme.id}"`);
    }
    byId.set(theme.id, theme);
  }
  const fallback = byId.get(DEFAULT_THEME_ID);
  if (fallback === undefined) {
    throw new Error(`No theme file defines the theme "${DEFAULT_THEME_ID}"`);
  }
  const find = (themeId: string): Theme | null => byId.get(themeId) ?? null;
  return {
    themes: [...byId.values()].sort(defaultFirst),
    fallback,
    find,
    resolve: (themeId) => (themeId === null ? null : find(themeId)) ?? fallback,
  };
}
